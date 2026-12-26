import {
  and,
  type AnyTable,
  type Database,
  eq,
  getTableColumns,
  getTableName,
  getTablePrimaryKey,
  gt,
  isNull,
  lte,
  or,
  rawSql,
  type TableRow,
} from "remix/data-table"

import { type KeptChangeKind } from "./kept-change-kinds.ts"
import { newRow } from "./new-row.ts"
import { type KeptChangeRow, keptChanges, keptRows } from "./tables.ts"

/*
 * A change that can be taken back. It happens at once, and what it replaced is kept beside it in the
 * same transaction (log 0012). `undo-change.server.ts` takes it back.
 */

/** Much longer than the message that offers the way back, which waits under the pointer. */
const KEPT_FOR = 60 * 60 * 1000

/** Values of a row by column, of any table. */
export type RowValues = Record<string, unknown>

/** Changes rows and keeps what they were. Whatever goes around it cannot be taken back. */
export type KeptChange = {
  id: string
  /**
   * Deletes the rows. What the database would delete with them has to be deleted here before them, or
   * it is lost.
   */
  remove(table: AnyTable, rows: RowValues[]): Promise<void>
  /** Writes the values over the row. */
  update<Table extends AnyTable>(
    table: Table,
    row: TableRow<Table>,
    values: Partial<TableRow<Table>>
  ): Promise<void>
}

/** Starts a change that can be taken back as a whole. */
export async function keepChange(
  transaction: Database,
  kind: KeptChangeKind
): Promise<KeptChange> {
  const { created_at, id } = newRow()
  await transaction.create(keptChanges, {
    id,
    kind,
    schema_version: await readSchemaVersion(transaction),
    undone_at: null,
    created_at,
  })

  let position = 0
  const keep = (
    table: AnyTable,
    key: RowValues,
    earlier: RowValues,
    later: RowValues | null
  ) =>
    transaction.create(keptRows, {
      change_id: id,
      position: position++,
      table_name: getTableName(table),
      row_key: toJson(key),
      earlier: toJson(earlier),
      later: later && toJson(later),
      outcome: null,
    })

  return {
    id,
    async remove(table, rows) {
      // All are kept first, because deleting one may delete another, as the other side of a relationship.
      for (const row of rows) {
        const earlier = pick(row, Object.keys(getTableColumns(table)))
        await keep(table, readKey(table, row), earlier, null)
      }
      for (const row of rows) {
        await transaction.delete(table, readKey(table, row))
      }
    },
    async update(table: AnyTable, row: RowValues, values: RowValues) {
      await transaction.update(table, readKey(table, row), values)
      const earlier = pick(row, Object.keys(values))
      await keep(table, readKey(table, { ...row, ...values }), earlier, values)
    },
  }
}

/** The change while it can still be taken back, or was. */
export async function findKeptChange(
  database: Database,
  id: string,
  kind: KeptChangeKind
): Promise<KeptChangeRow | null> {
  return database.findOne(keptChanges, {
    where: and(await isKept(database), eq("id", id), eq("kind", kind)),
  })
}

/** What a change has to be to be taken back. */
export async function isKept(database: Database) {
  const limit = readLimit()
  return and(
    or(gt("created_at", limit), gt("undone_at", limit)),
    eq("schema_version", await readSchemaVersion(database))
  )
}

/**
 * What a change is once its time has passed. One that was taken back has another hour from then on, in
 * which those deleted after it can come back too, and with them what it had to leave out.
 */
export function isExpired() {
  const limit = readLimit()
  return and(
    lte("created_at", limit),
    or(isNull("undone_at"), lte("undone_at", limit))
  )
}

/** Since when every change is still kept. Of what was before, some may be forgotten. */
export const readLimit = () => new Date(Date.now() - KEPT_FOR).toISOString()

async function readSchemaVersion(database: Database): Promise<number> {
  const { rows } = await database.exec(rawSql("PRAGMA schema_version"))
  return Number(rows![0]!["schema_version"])
}

/** The key of a row of the table, as `row_key` has it. */
export function readKey(table: AnyTable, row: RowValues): RowValues {
  return pick(row, getTablePrimaryKey(table))
}

export function toJson(values: RowValues): string {
  for (const [column, value] of Object.entries(values)) {
    if (typeof value === "object" && value !== null) {
      throw new TypeError(`The content of "${column}" cannot be kept.`)
    }
  }
  return JSON.stringify(values)
}

function pick(row: RowValues, columns: readonly string[]): RowValues {
  return Object.fromEntries(columns.map((column) => [column, row[column]]))
}