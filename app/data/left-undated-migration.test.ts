import * as assert from "remix/assert"
import { type Database, rawSql } from "remix/data-table"
import { loadMigrations } from "remix/data-table/migrations/node"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { openDatabase, type OpenDatabase } from "./database.server.ts"

const MIGRATION = "20261229093000"
const BEFORE = "20261225132700"

const NOW = "2026-12-29T12:00:00.000Z"

/** The dates as the columns have them: the first, its precision, the last and its precision. */
const DATES: [string, ...(string | null)[]][] = [
  ["none", null, "unknown", null, null],
  ["estimate", "1938-01-01", "unknown", null, null],
  ["span", "1938-01-01", "unknown", null, "unknown"],
  ["year", "1931-01-01", "year", null, null],
  ["around", "1931-01-01", "around", null, null],
  ["end", null, "unknown", "1940-01-01", "year"],
]

async function writeEvents(database: Database) {
  for (const [id, ...date] of DATES) {
    await database.exec(
      rawSql(
        `INSERT INTO events (id, type_id, date, date_precision, end_date, end_date_precision,
           created_at, updated_at)
         VALUES (?, (SELECT id FROM event_types LIMIT 1), ?, ?, ?, ?, ?, ?)`,
        [id, ...date, NOW, NOW]
      )
    )
  }
}

describe("the migration that lets an event be left without a date", () => {
  let connection: OpenDatabase
  let migrations: Awaited<ReturnType<typeof loadMigrations>>

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    migrations = await loadMigrations("db/migrations")
    await connection.database.migrate(migrations, { to: BEFORE })
    await writeEvents(connection.database)
  })

  afterEach(() => connection.close())

  const run = (query: string) => connection.database.exec(rawSql(query))
  const readRows = async () =>
    (await run("SELECT * FROM events ORDER BY id")).rows ?? []

  it("leaves nobody's date unanswered by itself, and goes back", async () => {
    const before = await readRows()
    await connection.database.migrate(migrations, { to: MIGRATION })
    assert.deepEqual(
      await readRows(),
      before.map((row) => ({ ...row, is_left_undated: 0 }))
    )

    await run("UPDATE events SET is_left_undated = 1 WHERE id = 'none'")
    await connection.database.migrate(migrations, {
      direction: "down",
      to: MIGRATION,
    })
    assert.deepEqual(await readRows(), before)
  })

  it("refuses the answer beside a date of which something is known", async () => {
    await connection.database.migrate(migrations, { to: MIGRATION })
    const leave = (id: string) =>
      run(`UPDATE events SET is_left_undated = 1 WHERE id = '${id}'`)
    for (const id of ["none", "estimate", "span"]) await leave(id)
    for (const id of ["year", "around", "end"]) {
      await assert.rejects(() => leave(id))
    }
    await assert.rejects(() =>
      run(
        "UPDATE events SET date = '1938-01-01', date_precision = 'year' WHERE id = 'none'"
      )
    )
    await assert.rejects(() =>
      run("UPDATE events SET is_left_undated = 2 WHERE id = 'none'")
    )
  })
})