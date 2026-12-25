import {
  and,
  type AnyTable,
  type Database,
  eq,
  getTableName,
  inList,
  ne,
  notNull,
  or,
  rawSql,
} from "remix/data-table"

import { findEvents } from "./events.server.ts"
import {
  isKept,
  readKey,
  type RowValues,
  toJson,
} from "./kept-changes.server.ts"
import { findLifeEvents } from "./life-events.server.ts"
import {
  type KeptChangeRow,
  keptChanges,
  type KeptRow,
  keptRows,
  type PersonEventRow,
  personEvents,
  persons,
} from "./tables.ts"
import * as tables from "./tables.ts"

/** A row that could not be put back, as it was. */
export type LeftOutRow = { table: AnyTable; earlier: RowValues }

/** What SQLite calls these errors by. */
const UNIQUE = 2067
const PRIMARY_KEY = 1555

type PutBack = { kept: KeptRow; key: RowValues; table: AnyTable }

/**
 * Takes a change back, from its last step to the first, and says what could not be put back. A row that
 * belongs to one that is gone by now waits, and comes back with the change that took that one away. A
 * value somebody has replaced since stays as they wrote it. A change taken back already is left alone.
 */
export async function undoChange(
  transaction: Database,
  change: KeptChangeRow
): Promise<LeftOutRow[]> {
  if (change.undone_at === null) {
    const rows = await listRowsToPutBack(transaction, change.id)
    await transaction.exec(rawSql("PRAGMA defer_foreign_keys = ON"))

    const putBack: PutBack[] = []
    for (const kept of rows) {
      const table = findTable(kept.table_name)
      const row = { kept, key: JSON.parse(kept.row_key) as RowValues, table }
      const isOutdated =
        kept.change_id !== change.id &&
        (await isLifeEventReplaced(transaction, row))
      if (!isOutdated && (await putRowBack(transaction, row))) putBack.push(row)
      else await writeOutcome(transaction, kept, "replaced")
    }
    const returned = await leaveOutOrphans(transaction, putBack)
    for (const row of putBack) {
      const outcome = returned.includes(row) ? "returned" : "waiting"
      await writeOutcome(transaction, row.kept, outcome)
    }
    await transaction.update(keptChanges, change.id, {
      undone_at: new Date().toISOString(),
    })
  }

  const leftOut = await transaction
    .query(keptRows)
    .where({ change_id: change.id })
    .where(ne("outcome", "returned"))
    .orderBy("position")
    .all()
  return leftOut.map(({ earlier, table_name }) => ({
    table: findTable(table_name),
    earlier: JSON.parse(earlier) as RowValues,
  }))
}

function writeOutcome(
  transaction: Database,
  { change_id, position }: KeptRow,
  outcome: KeptRow["outcome"]
) {
  return transaction.update(keptRows, { change_id, position }, { outcome })
}

/** The rows of the change, then those that wait since another one was taken back. */
async function listRowsToPutBack(
  transaction: Database,
  changeId: string
): Promise<KeptRow[]> {
  const undone = await transaction
    .query(keptChanges)
    .where(and(await isKept(transaction), notNull("undone_at")))
    .select("id")
    .orderBy("undone_at", "desc")
    .all()
  const undoneIds = undone.map(({ id }) => id)
  const rows = await transaction
    .query(keptRows)
    .where(
      or(
        eq("change_id", changeId),
        and(inList("change_id", undoneIds), eq("outcome", "waiting"))
      )
    )
    .orderBy("position", "desc")
    .all()
  return [changeId, ...undoneIds].flatMap((id) =>
    rows.filter((row) => row.change_id === id)
  )
}

/**
 * Whether the row is a birth or a death of somebody who has been in the archive without it, and whose
 * form has another one by now, or says that they live.
 */
async function isLifeEventReplaced(
  transaction: Database,
  { kept, key, table }: PutBack
): Promise<boolean> {
  if (table !== personEvents) return false
  const link = { ...key, ...JSON.parse(kept.earlier) } as PersonEventRow
  if (link.role !== "own") return false
  const event = (await findEvents(transaction, [link.event_id])).get(
    link.event_id
  )
  if (event?.key !== "birth" && event?.key !== "death") return false
  const person = await transaction.find(persons, link.person_id)
  if (event.key === "death" && person?.is_alive) return true
  const recorded = await findLifeEvents(transaction, link.person_id)
  return recorded[event.key] !== null
}

/** Whether the row is as it was before the change. */
async function putRowBack(
  transaction: Database,
  { kept, key, table }: PutBack
): Promise<boolean> {
  const earlier = JSON.parse(kept.earlier) as RowValues
  if (kept.later === null) {
    return isWritten(transaction.create(table, earlier))
  }
  const later = JSON.parse(kept.later) as RowValues
  const row = (await transaction.find(table, key)) as RowValues | null
  // What somebody has written since is newer than what the change replaced.
  if (row === null || !hasValues(row, later)) return false
  return isWritten(transaction.update(table, key, earlier))
}

/** `false` when another row has by now a value that only one may have, such as the name of a type. */
async function isWritten(write: Promise<unknown>): Promise<boolean> {
  try {
    await write
    return true
  } catch (error) {
    const { cause } = error as { cause?: { errcode?: number } }
    if (cause?.errcode === UNIQUE || cause?.errcode === PRIMARY_KEY) {
      return false
    }
    throw error
  }
}

/**
 * Takes away the rows that point at one that is gone, and returns the rest. Others that were there
 * before are not ours to touch.
 */
async function leaveOutOrphans(
  transaction: Database,
  putBack: PutBack[]
): Promise<PutBack[]> {
  /** From the first step of the change, the one put back last. */
  const steps = putBack.toReversed()
  const orphans = new Set<PutBack>()
  for (const table of new Set(putBack.map((row) => row.table))) {
    const name = getTableName(table)
    const { rows: violations = [] } = await transaction.exec(
      rawSql(`PRAGMA foreign_key_check(${name})`)
    )
    for (const { rowid } of violations) {
      const { rows = [] } = await transaction.exec(
        rawSql(`SELECT * FROM ${name} WHERE rowid = ?`, [rowid])
      )
      // Whatever the change did to this row, any step of it may hold what is gone.
      let key = toJson(readKey(table, rows[0]!))
      for (const step of steps) {
        if (step.table !== table || toJson(currentKey(step)) !== key) continue
        orphans.add(step)
        key = toJson(step.key)
      }
    }
  }
  if (orphans.size === 0) return putBack

  for (const orphan of steps.filter((step) => orphans.has(step))) {
    const { kept, key, table } = orphan
    if (kept.later === null) await transaction.delete(table, key)
    else {
      const later = JSON.parse(kept.later) as RowValues
      await transaction.update(table, currentKey(orphan), later)
    }
  }
  // Deleting one row deletes those that belong to it, which were put back with it.
  const rest: PutBack[] = []
  for (const row of putBack) {
    if (orphans.has(row)) continue
    const { table } = row
    if ((await transaction.find(table, currentKey(row))) !== null) {
      rest.push(row)
    }
  }
  return rest
}

/** The key the row has once it is back, which the change may have written over. */
function currentKey({ kept, key, table }: PutBack): RowValues {
  return readKey(table, { ...key, ...JSON.parse(kept.earlier) })
}

function hasValues(row: RowValues, values: RowValues): boolean {
  return Object.entries(values).every(
    ([column, value]) => row[column] === value
  )
}

function findTable(name: string): AnyTable {
  return Object.values(tables).find((table) => getTableName(table) === name)!
}