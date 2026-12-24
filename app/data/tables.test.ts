import * as assert from "remix/assert"
import { getTableColumns, getTableName, rawSql } from "remix/data-table"
import { describe, it } from "remix/test"

import { migrateDatabase, openDatabase } from "./database.server.ts"
import * as tables from "./tables.ts"

describe("the tables", () => {
  it("name the columns the migrations make", async () => {
    const { close, database } = openDatabase(":memory:")
    await migrateDatabase(database)

    const { rows = [] } = await database.exec(
      rawSql(
        `SELECT m.name AS table_name, c.name AS column_name
         FROM sqlite_schema m, pragma_table_info(m.name) c
         WHERE m.type = 'table' AND m.name <> 'data_table_migrations'
         ORDER BY m.name, c.cid`
      )
    )
    const migrated: Record<string, string[]> = {}
    for (const row of rows) {
      ;(migrated[String(row["table_name"])] ??= []).push(
        String(row["column_name"])
      )
    }

    const described = Object.fromEntries(
      Object.values(tables).map((table) => [
        getTableName(table),
        Object.keys(getTableColumns(table)),
      ])
    )
    assert.deepEqual(described, migrated)
    await close()
  })
})