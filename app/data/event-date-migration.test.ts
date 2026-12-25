import * as assert from "remix/assert"
import { type Database, rawSql } from "remix/data-table"
import { loadMigrations } from "remix/data-table/migrations/node"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { readDateSpan, writeDateSpan } from "../utils/public/date-text.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { fromSpanColumns, toSpanColumns } from "./date-columns.ts"
import { listEventTypes } from "./event-types.server.ts"
import { newRow } from "./new-row.ts"
import { events } from "./tables.ts"

const MIGRATION = "20261224151719"

async function insertEvent(database: Database, name: string, columns: object) {
  const [type] = await listEventTypes(database)
  const row = { ...newRow(), name, type_id: type!.id, ...columns }
  await database.create(events, row)
  return row.id
}

describe("the migration that adds the precision of dates", () => {
  let connection: OpenDatabase

  beforeEach(() => {
    connection = openDatabase(":memory:")
  })

  afterEach(() => connection.close())

  it("takes the dates there are for whole ones, and gives them back", async () => {
    const { database } = connection
    const migrations = await loadMigrations("db/migrations")
    const readRows = async () =>
      (await database.exec(rawSql("SELECT * FROM events ORDER BY name"))).rows
    const dates = async () =>
      (await readRows())?.map((row) => [row["name"], row["date"]])

    await database.migrate(migrations, { to: "20261224130000" })
    const now = new Date().toISOString()
    await database.exec(
      rawSql(
        `INSERT INTO events (id, name, type, date, created_at, updated_at)
         VALUES ('a', 'none', 'test', NULL, '${now}', '${now}'),
                ('b', 'whole', 'test', '1923-05-12', '${now}', '${now}')`
      )
    )
    await database.exec(
      rawSql(
        `INSERT INTO persons (id, last_name, created_at, updated_at)
         VALUES ('p', 'Zkušební', '${now}', '${now}')`
      )
    )
    await database.exec(rawSql("INSERT INTO person_events VALUES ('p', 'b')"))

    await database.migrate(migrations)
    assert.deepEqual(
      (await database.query(events).orderBy("name").all()).map((row) =>
        writeDateSpan(fromSpanColumns(row))
      ),
      ["datum neznámé", "12. 5. 1923"]
    )

    await insertEvent(database, "year", toSpanColumns(readDateSpan("1931")!))
    await database.migrate(migrations, { direction: "down", to: MIGRATION })
    // The first of January was never known.
    assert.deepEqual(await dates(), [
      ["none", null],
      ["whole", "1923-05-12"],
      ["year", null],
    ])
    assert.ok(!Object.keys((await readRows())![0]!).includes("end_date"))
    const links = await database.exec(rawSql("SELECT * FROM person_events"))
    assert.equal(links.rows?.length, 1)
  })

  it("keeps every date a text can say", async () => {
    const { database } = connection
    await migrateDatabase(database)

    for (const text of [
      "12. 5. 1923",
      "9. 1940",
      "1931",
      "okolo 1868",
      "1938?",
      "datum neznámé",
      "1940–1948",
      "9. 1940 – 30. 6. 1948",
      "1940–?",
      "?–okolo 1948",
    ]) {
      const span = toSpanColumns(readDateSpan(text)!)
      const id = await insertEvent(database, text, span)
      const row = await database.query(events).where({ id }).first()
      assert.equal(
        writeDateSpan(fromSpanColumns(row!)),
        writeDateSpan(readDateSpan(text)!)
      )
    }
  })

  it("stores no other day in place of one that never was", () => {
    const span = readDateSpan("31. 2. 1923")!
    assert.throws(() => toSpanColumns(span), RangeError)
  })

  it("refuses a date that is not what its precision says", async () => {
    const { database } = connection
    await migrateDatabase(database)

    for (const columns of [
      { date: "1923-05-12" },
      { date: null, date_precision: "year" },
      { date: "1931-05-01", date_precision: "year" },
      { date: "1940-09-02", date_precision: "month" },
      { date: "1923-02-30", date_precision: "day" },
      { date: "nonsense", date_precision: "day" },
      { date: "1938-05-01", date_precision: "unknown" },
      { end_date: "1948-01-01" },
      { end_date: null, end_date_precision: "year" },
      { end_date: "1948-05-01", end_date_precision: "around" },
    ]) {
      await assert.rejects(
        async () => insertEvent(database, "refused", columns),
        undefined,
        JSON.stringify(columns)
      )
    }
  })
})