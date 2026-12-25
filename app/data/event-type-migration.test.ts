import * as assert from "remix/assert"
import { type Database, rawSql } from "remix/data-table"
import { loadMigrations } from "remix/data-table/migrations/node"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { openDatabase, type OpenDatabase } from "./database.server.ts"
import { findEventType, listEventTypes } from "./event-types.server.ts"

const MIGRATION = "20261225081906"
const BEFORE = "20261224151719"

type OldEvent = {
  type: string
  name?: string
  createdAt?: string
  /** Who is linked to it; a name with an exclamation mark is marked as living. */
  persons?: string[]
}

/** Writes the events as the schema before the migration held them, named `e0`, `e1` and so on. */
async function writeOldEvents(database: Database, events: OldEvent[]) {
  const now = "2026-12-24T12:00:00.000Z"
  const persons = new Set(events.flatMap((event) => event.persons ?? []))
  for (const person of persons) {
    await database.exec(
      rawSql(
        `INSERT INTO persons (id, last_name, is_alive, created_at, updated_at)
         VALUES (?, 'Zkušební', ?, ?, ?)`,
        [person, person.endsWith("!") ? 1 : 0, now, now]
      )
    )
  }
  for (const [index, event] of events.entries()) {
    const id = `e${index}`
    await database.exec(
      rawSql(
        `INSERT INTO events (id, name, type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [id, event.name ?? id, event.type, event.createdAt ?? now, now]
      )
    )
    for (const person of event.persons ?? []) {
      await database.exec(
        rawSql(
          "INSERT INTO person_events (person_id, event_id) VALUES (?, ?)",
          [person, id]
        )
      )
    }
  }
}

describe("the migration that makes the types of events a table", () => {
  let connection: OpenDatabase
  let migrations: Awaited<ReturnType<typeof loadMigrations>>

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    migrations = await loadMigrations("db/migrations")
    await connection.database.migrate(migrations, { to: BEFORE })
  })

  afterEach(() => connection.close())

  const migrate = () =>
    connection.database.migrate(migrations, { to: MIGRATION })

  async function read(query: string) {
    const { rows = [] } = await connection.database.exec(rawSql(query))
    return rows.map((row) => Object.values(row))
  }

  const readTypes = () =>
    read(`SELECT event_types.key, event_types.name FROM events
          JOIN event_types ON event_types.id = events.type_id ORDER BY events.id`)
  const readRoles = () =>
    read(`SELECT event_id, person_id, role FROM person_events
          ORDER BY event_id, person_id`)

  it("comes with the types the app recognises, in an empty archive too", async () => {
    await migrate()

    assert.deepEqual(
      await read("SELECT key, name FROM event_types ORDER BY key"),
      [
        ["birth", "Narození"],
        ["death", "Úmrtí"],
        ["divorce", "Rozvod"],
        ["marriage", "Sňatek"],
        ["moving", "Stěhování"],
      ]
    )
    assert.ok(
      (await read("SELECT id, created_at FROM event_types")).every(
        ([id, createdAt]) =>
          /^[a-z][a-z0-9]{23}$/.test(String(id)) &&
          new Date(String(createdAt)).toISOString() === createdAt
      )
    )
  })

  it("recognises a type by its key or its Czech name, however written", async () => {
    const texts = {
      birth: ["birth", "Birth", "Narození", "NAROZENÍ", " narozeni\t"],
      death: ["death", "Úmrtí", "ÚMRTÍ", "umrti\u00a0"],
      marriage: ["marriage", "Sňatek", "SŇATEK", "snatek"],
      divorce: ["divorce", "ROZVOD"],
      moving: ["moving", "Stěhování", "STĚHOVÁNÍ", "stehovani"],
    }
    const cases = Object.entries(texts).flatMap(([key, written]) =>
      written.map((type) => ({ key, type }))
    )
    for (const { key, type } of cases) {
      await writeOldEvents(connection.database, [{ type }])
      await migrate()
      assert.deepEqual((await readTypes())[0]?.[0], key, JSON.stringify(type))

      await connection.close()
      connection = openDatabase(":memory:")
      await connection.database.migrate(migrations, { to: BEFORE })
    }
  })

  it("makes one type of the texts that are one word, and joins nothing by meaning", async () => {
    await writeOldEvents(connection.database, [
      { type: "KŘEST" },
      { type: "Křest" },
      { type: "Křest " },
      { type: "krest" },
      { type: "Svatba" },
      { type: "Přestěhování" },
      // Written as often as each other, so the older one gives the name.
      { type: "škola", createdAt: "2026-12-24T11:00:00.000Z" },
      { type: "Škola" },
    ])
    await migrate()

    assert.deepEqual(
      (await readTypes()).map(([key, name]) => key ?? name),
      [
        "Křest",
        "Křest",
        "Křest",
        "Křest",
        "Svatba",
        "Přestěhování",
        "škola",
        "škola",
      ]
    )
    assert.deepEqual(await read("SELECT count(*) FROM event_types"), [[9]])
  })

  it("tells the same texts apart as the app does", async () => {
    const texts = [
      "Narození".normalize("NFD"),
      "ÚMRTÍ".normalize("NFD"),
      "Škôlka",
      "ŠKÔLKA".normalize("NFD"),
      "Übersiedlung",
      "übersiedlung",
      "Křest",
      "Biřmování",
      "PŮST".normalize("NFD"),
      "půst",
    ]
    await writeOldEvents(
      connection.database,
      texts.map((type) => ({ type }))
    )
    await migrate()

    const types = await listEventTypes(connection.database)
    assert.deepEqual(
      (await readTypes()).map(([, name]) => name),
      texts.map((text) => findEventType(types, text)?.name)
    )
    assert.equal(types.length, 5 + 5)
  })

  it("drops a name that only repeats the type", async () => {
    await writeOldEvents(connection.database, [
      { type: "birth", name: "Narození " },
      { type: "birth", name: "Narození Anny" },
      { type: "Křest", name: "Křest" },
    ])
    await migrate()

    assert.deepEqual(await read("SELECT name FROM events ORDER BY id"), [
      [null],
      ["Narození Anny"],
      [null],
    ])
  })

  it("names the type nobody wrote, also where somebody typed that name", async () => {
    await writeOldEvents(connection.database, [
      { type: "" },
      { type: " \n" },
      { type: "neurčený typ" },
      { type: "", name: "  " },
    ])
    await migrate()

    assert.deepEqual(
      await readTypes(),
      Array.from({ length: 4 }, () => [null, "Neurčený typ"])
    )
    assert.deepEqual(await read("SELECT name FROM events ORDER BY id"), [
      ["e0"],
      ["e1"],
      ["e2"],
      [null],
    ])
  })

  it("takes an event of one person for theirs and leaves the rest open", async () => {
    await writeOldEvents(connection.database, [
      { type: "birth", persons: ["anna"] },
      { type: "death", persons: ["anna"] },
      // Hers or her husband's? She is marked as living.
      { type: "death", persons: ["widow!"] },
      { type: "birth", persons: ["mother", "son"] },
      { type: "Sňatek", persons: ["bride", "groom"] },
      { type: "Křest", persons: ["anna"] },
      { type: "birth", persons: ["mother"] },
      { type: "Narození", persons: ["twice"] },
      { type: "birth", persons: ["twice"] },
      { type: "death", persons: ["twice"] },
      { type: "Křest", persons: ["twice"] },
      { type: "moving" },
    ])
    await migrate()

    assert.deepEqual(await readRoles(), [
      ["e0", "anna", "own"],
      ["e1", "anna", "own"],
      ["e10", "twice", "own"],
      ["e2", "widow!", null],
      ["e3", "mother", null],
      ["e3", "son", null],
      ["e4", "bride", null],
      ["e4", "groom", null],
      ["e5", "anna", "own"],
      ["e6", "mother", "own"],
      ["e7", "twice", null],
      ["e8", "twice", null],
      ["e9", "twice", "own"],
    ])
  })

  it("goes down to texts it recognises on the way up again", async () => {
    const { database } = connection
    await writeOldEvents(database, [
      { type: "Narození", persons: ["anna"] },
      { type: "Křest", persons: ["anna"] },
      { type: "umrti", name: "" },
    ])
    await migrate()
    const roles = await readRoles()
    // A renamed built-in type is still the one with the key.
    await database.exec(
      rawSql("UPDATE event_types SET name = 'Porod' WHERE key = 'birth'")
    )

    await database.migrate(migrations, { direction: "down", to: MIGRATION })
    assert.deepEqual(await read("SELECT type, name FROM events ORDER BY id"), [
      ["birth", "e0"],
      ["Křest", "e1"],
      ["death", "Úmrtí"],
    ])
    assert.deepEqual(await read("SELECT * FROM person_events"), [
      ["anna", "e0"],
      ["anna", "e1"],
    ])

    await migrate()
    assert.deepEqual(await readTypes(), [
      ["birth", "Narození"],
      [null, "Křest"],
      ["death", "Úmrtí"],
    ])
    assert.deepEqual(await readRoles(), roles)
  })

  it("keeps a type that an event has, and refuses an unknown role", async () => {
    const { database } = connection
    await writeOldEvents(database, [{ type: "Křest", persons: ["anna"] }])
    await migrate()

    for (const query of [
      "DELETE FROM event_types WHERE name = 'Křest'",
      "UPDATE person_events SET role = 'guest'",
      "UPDATE event_types SET key = 'christening' WHERE name = 'Křest'",
      "UPDATE events SET type_id = 'missing'",
    ]) {
      await assert.rejects(
        async () => database.exec(rawSql(query)),
        undefined,
        query
      )
    }
  })
})