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
import { takeAwayClashes } from "./relationship-clashes.server.ts"
import {
  type KeptChangeRow,
  keptChanges,
  type KeptRow,
  keptRows,
  type PersonEventRow,
  personEvents,
  persons,
  relationships,
} from "./tables.ts"
import * as tables from "./tables.ts"

/** A row that could not be put back, as it was, and whether it may still come back with another change. */
export type LeftOutRow = {
  table: AnyTable
  earlier: RowValues
  outcome: Exclude<Outcome, "returned">
}

/** What SQLite calls these errors by. */
const UNIQUE = 2067
const PRIMARY_KEY = 1555

type Outcome = NonNullable<KeptRow["outcome"]>

type PutBack = { kept: KeptRow; key: RowValues; table: AnyTable }

/**
 * Takes a change back, from its last step to the first, and says what could not be put back. A row that
 * belongs to one that is gone by now waits, and comes back with the change that took that one away. A
 * value somebody has replaced since stays as they wrote it, and a relationship gives way to one written
 * since that it cannot be beside. What had waited and gives way now is among the answer too. A change
 * taken back already is left alone.
 */
export async function undoChange(
  transaction: Database,
  change: KeptChangeRow
): Promise<LeftOutRow[]> {
  const givenUp: KeptRow[] = []
  if (change.undone_at === null) {
    const rows = await listRowsToPutBack(transaction, change.id)
    const corrected = await listCorrectedSince(transaction, rows, change)
    await transaction.exec(rawSql("PRAGMA defer_foreign_keys = ON"))

    const putBack: PutBack[] = []
    const isOwn = (row: KeptRow) => row.change_id === change.id
    // They are judged by what the person has, so all of it has to be back, but nothing that waited.
    const ordered = [
      ...rows.filter((row) => isOwn(row) && !corrected.has(row)),
      ...corrected,
      ...rows.filter((row) => !isOwn(row)),
    ]
    for (const kept of ordered) {
      const table = findTable(kept.table_name)
      const row = { kept, key: JSON.parse(kept.row_key) as RowValues, table }
      const isJudged = !isOwn(kept) || corrected.has(kept)
      const isOutdated =
        isJudged && (await isLifeEventReplaced(transaction, row))
      const outcome = isOutdated
        ? "replaced"
        : await putRowBack(transaction, row)
      if (outcome === "returned") putBack.push(row)
      else await writeOutcome(transaction, kept, outcome)
    }
    const returned = await leaveOutOrphans(transaction, putBack)
    const clashing = await leaveOutClashes(transaction, returned)
    for (const row of putBack) {
      const { kept } = row
      const isClashing = clashing.includes(row)
      if (isClashing) {
        await writeOutcome(transaction, kept, "replaced")
        if (kept.change_id !== change.id) givenUp.push(kept)
        continue
      }
      const outcome = returned.includes(row) ? "returned" : "waiting"
      await writeOutcome(transaction, kept, outcome)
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
  return [
    ...leftOut.map((row) => ({ ...row, outcome: row.outcome! })),
    ...givenUp.map((row) => ({ ...row, outcome: "replaced" as const })),
  ].map(({ earlier, outcome, table_name }) => ({
    table: findTable(table_name),
    earlier: JSON.parse(earlier) as RowValues,
    // The query leaves out the rest.
    outcome: outcome as LeftOutRow["outcome"],
  }))
}

/** Takes away the relationships that cannot be beside what has come since, and returns them. */
async function leaveOutClashes(
  transaction: Database,
  putBack: PutBack[]
): Promise<PutBack[]> {
  const rows = putBack.filter(({ table }) => table === relationships)
  const clashingIds = await takeAwayClashes(
    transaction,
    rows.map(({ kept, key }) => ({
      changeId: kept.change_id,
      id: String(key["id"]),
    }))
  )
  return rows.filter(({ key }) => clashingIds.includes(String(key["id"])))
}

function writeOutcome(
  transaction: Database,
  { change_id, position }: KeptRow,
  outcome: Outcome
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
 * The links that the change took away and whose event has been corrected since, so it may be a birth or a
 * death by now. The person had the others beside the rest of what comes back with them.
 */
async function listCorrectedSince(
  transaction: Database,
  rows: KeptRow[],
  { created_at, id }: KeptChangeRow
): Promise<Set<KeptRow>> {
  const links = rows
    .filter(({ change_id, later, table_name }) => {
      const isLink = table_name === getTableName(personEvents)
      return isLink && change_id === id && later === null
    })
    .map((kept) => {
      const { event_id } = JSON.parse(kept.earlier) as PersonEventRow
      return { eventId: event_id, kept }
    })
  const found = await findEvents(
    transaction,
    links.map(({ eventId }) => eventId)
  )
  return new Set(
    links
      .filter(({ eventId }) => {
        const event = found.get(eventId)
        return event !== undefined && event.updatedAt >= created_at
      })
      .map(({ kept }) => kept)
  )
}

/**
 * Whether the row is a birth or a death of somebody who has another one by now, or is marked as living.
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

async function putRowBack(
  transaction: Database,
  { kept, key, table }: PutBack
): Promise<Outcome> {
  const earlier = JSON.parse(kept.earlier) as RowValues
  if (kept.later === null) {
    return tryToWrite(transaction.create(table, earlier))
  }
  const later = JSON.parse(kept.later) as RowValues
  const row = (await transaction.find(table, key)) as RowValues | null
  if (row === null) return "waiting"
  // What somebody has written since is newer than what the change replaced.
  if (!hasValues(row, later)) return "replaced"
  return tryToWrite(transaction.update(table, key, earlier))
}

/** Another row may have by now a value that only one can have, such as the name of a type. */
async function tryToWrite(write: Promise<unknown>): Promise<Outcome> {
  try {
    await write
    return "returned"
  } catch (error) {
    const { cause } = error as { cause?: { errcode?: number } }
    if (cause?.errcode === UNIQUE || cause?.errcode === PRIMARY_KEY) {
      return "replaced"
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
  const orphans = await findOrphans(transaction, putBack)
  if (orphans.length === 0) return putBack

  for (const orphan of orphans) {
    const { kept, key, table } = orphan
    if (kept.later === null) await transaction.delete(table, key)
    else {
      const later = JSON.parse(kept.later) as RowValues
      await transaction.update(table, currentKey(orphan), later)
    }
  }
  // Deleting one row deletes those that belong to it, which were put back with it.
  const candidates = putBack.filter((row) => !orphans.includes(row))
  const rest: PutBack[] = []
  for (const [index, row] of candidates.entries()) {
    let key = currentKey(row)
    // One put back after it may have moved it to somebody else.
    for (const step of candidates.slice(index + 1)) {
      const isSameRow =
        step.table === row.table && toJson(step.key) === toJson(key)
      if (isSameRow) key = currentKey(step)
    }
    if ((await transaction.find(row.table, key)) !== null) rest.push(row)
  }
  // What an earlier change put into the same row may point at something that is gone too.
  return leaveOutOrphans(transaction, rest)
}

/** The rows that point at one that is gone, in the order they have to be taken away. */
async function findOrphans(
  transaction: Database,
  putBack: PutBack[]
): Promise<PutBack[]> {
  const lastFirst = putBack.toReversed()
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
      // Any step of the change that wrote the row last may hold what is gone. Those of another change
      // stay, because the row may be right without this one.
      let key = toJson(readKey(table, rows[0]!))
      let changeId: string | undefined
      for (const step of lastFirst) {
        if (step.table !== table || toJson(currentKey(step)) !== key) continue
        changeId ??= step.kept.change_id
        if (step.kept.change_id !== changeId) break
        orphans.add(step)
        key = toJson(step.key)
      }
    }
  }
  return lastFirst.filter((row) => orphans.has(row))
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