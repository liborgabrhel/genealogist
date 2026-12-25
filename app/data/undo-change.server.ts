import {
  and,
  type AnyTable,
  type Database,
  getTableName,
  inList,
  notNull,
  rawSql,
} from "remix/data-table"

import {
  isKept,
  readKey,
  type RowValues,
  toJson,
} from "./kept-changes.server.ts"
import {
  type KeptChangeRow,
  keptChanges,
  type KeptRow,
  keptRows,
} from "./tables.ts"
import * as tables from "./tables.ts"

/** A row that could not be put back, as it was. */
export type LeftOutRow = { table: AnyTable; earlier: RowValues }

type PutBack = { kept: KeptRow; key: RowValues; table: AnyTable }

/**
 * Takes a change back, from its last step to the first, and says what could not be put back: a row that
 * belongs to one that is gone by now, or a value somebody has changed since. It stays kept, and comes
 * back with the change that took away what it is missing. A change taken back already is left alone.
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
      if (await putRowBack(transaction, row)) putBack.push(row)
    }
    for (const { kept } of await leaveOutOrphans(transaction, putBack)) {
      const { change_id, position } = kept
      const key = { change_id, position }
      await transaction.update(keptRows, key, { is_undone: true })
    }
    await transaction.update(keptChanges, change.id, {
      undone_at: new Date().toISOString(),
    })
  }

  const leftOut = await transaction
    .query(keptRows)
    .where({ change_id: change.id, is_undone: false })
    .orderBy("position")
    .all()
  return leftOut.map(({ earlier, table_name }) => ({
    table: findTable(table_name),
    earlier: JSON.parse(earlier) as RowValues,
  }))
}

/** The rows of the change, then those that changes taken back before it had to leave out. */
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
  const rows = await transaction
    .query(keptRows)
    .where({ is_undone: false })
    .where(inList("change_id", [changeId, ...undone.map(({ id }) => id)]))
    .orderBy("position", "desc")
    .all()
  const order = [changeId, ...undone.map(({ id }) => id)]
  return order.flatMap((id) => rows.filter((row) => row.change_id === id))
}

/** Whether the row is as it was before the change. */
async function putRowBack(
  transaction: Database,
  { kept, key, table }: PutBack
): Promise<boolean> {
  const earlier = JSON.parse(kept.earlier) as RowValues
  if (kept.later === null) {
    await transaction.create(table, earlier)
    return true
  }
  const later = JSON.parse(kept.later) as RowValues
  const row = (await transaction.find(table, key)) as RowValues | null
  // What somebody has written since is newer than what the change replaced.
  if (row === null || !hasValues(row, later)) return false
  await transaction.update(table, key, earlier)
  return true
}

/**
 * Takes away the rows that point at one that is gone, and returns the rest. Others that were there
 * before are not ours to touch.
 */
async function leaveOutOrphans(
  transaction: Database,
  putBack: PutBack[]
): Promise<PutBack[]> {
  const orphans: PutBack[] = []
  for (const table of new Set(putBack.map((row) => row.table))) {
    const name = getTableName(table)
    const { rows: violations = [] } = await transaction.exec(
      rawSql(`PRAGMA foreign_key_check(${name})`)
    )
    for (const { rowid } of violations) {
      const { rows = [] } = await transaction.exec(
        rawSql(`SELECT * FROM ${name} WHERE rowid = ?`, [rowid])
      )
      const key = toJson(readKey(table, rows[0]!))
      const orphan = putBack.find(
        (row) =>
          row.table === table && toJson(readKey(table, currentKey(row))) === key
      )
      if (orphan !== undefined) orphans.push(orphan)
    }
  }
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
  const rest: PutBack[] = []
  for (const row of putBack) {
    if (orphans.includes(row)) continue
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