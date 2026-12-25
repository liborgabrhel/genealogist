import * as assert from "remix/assert"
import { rawSql } from "remix/data-table"
import { loadMigrations } from "remix/data-table/migrations/node"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  INVERSE_TYPES,
  RELATIONSHIP_TYPES,
} from "../utils/public/relationship-types.ts"
import { openDatabase, type OpenDatabase } from "./database.server.ts"

const MIGRATION = "20261225113537"
const BEFORE = "20261225093424"
const NOW = "2026-12-24T12:00:00.000Z"

type OldRelationship = [
  source: string,
  type: string,
  target: string,
  note?: string,
]

describe("the migration that gives relationships their types", () => {
  let connection: OpenDatabase
  let migrations: Awaited<ReturnType<typeof loadMigrations>>

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    migrations = await loadMigrations("db/migrations")
    await connection.database.migrate(migrations, { to: BEFORE })
    await run(
      `INSERT INTO persons (id, first_name, last_name, note, created_at, updated_at) VALUES
        ('josef', 'Josef', 'Zkušební', NULL, '${NOW}', '${NOW}'),
        ('marie', 'Marie', 'Zkušební', 'Podle matriky.', '${NOW}', '${NOW}'),
        ('maly', NULL, 'Malý', '', '${NOW}', '${NOW}')`
    )
  })

  afterEach(() => connection.close())

  const run = (sql: string, values: (string | null)[] = []) =>
    connection.database.exec(rawSql(sql, values))

  const migrate = () =>
    connection.database.migrate(migrations, { to: MIGRATION })

  async function readRows(sql: string) {
    const { rows = [] } = await run(sql)
    return rows.map((row) => Object.values(row))
  }

  /** Written in the order given, each a second after the one before. */
  async function writeRelationships(relationships: OldRelationship[]) {
    for (const [
      index,
      [source, type, target, note],
    ] of relationships.entries()) {
      const time = `2026-12-24T12:00:${String(index).padStart(2, "0")}.000Z`
      await run(
        `INSERT INTO relationship_types (id, name, created_at, updated_at)
         VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING`,
        [`type of ${type}`, type, time, time]
      )
      await run(
        `INSERT INTO relationships
           (id, source_person_id, target_person_id, type_id, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          `r${index}`,
          source,
          target,
          `type of ${type}`,
          note ?? null,
          time,
          time,
        ]
      )
    }
  }

  const readRelationships = () =>
    readRows(
      `SELECT source_person_id, type, target_person_id, note FROM relationships
       ORDER BY source_person_id, target_person_id, type`
    )

  const readNotes = () => readRows("SELECT id, note FROM persons ORDER BY id")

  it("passes through an archive without a relationship", async () => {
    const notes = await readNotes()
    await migrate()

    assert.deepEqual(await readRelationships(), [])
    assert.deepEqual(await readNotes(), notes)
  })

  it("keeps every type it has a key for, with the row from the other side", async () => {
    for (const type of RELATIONSHIP_TYPES) {
      await writeRelationships([["josef", type, "marie", "Z dopisu."]])
      await migrate()

      assert.deepEqual(
        await readRelationships(),
        [
          ["josef", type, "marie", "Z dopisu."],
          ["marie", INVERSE_TYPES[type], "josef", "Z dopisu."],
        ],
        type
      )
      await connection.database.migrate(migrations, {
        direction: "down",
        to: MIGRATION,
      })
      await run("DELETE FROM relationships")
      await run("DELETE FROM relationship_types")
    }
  })

  it("reads a key whatever its letters and the spaces around it", async () => {
    await writeRelationships([["josef", " Ex-Spouse\t", "marie"]])
    await migrate()

    assert.deepEqual(await readRelationships(), [
      ["josef", "ex-spouse", "marie", null],
      ["marie", "ex-spouse", "josef", null],
    ])
  })

  it("keeps the oldest of the same relationship and the notes of all", async () => {
    await writeRelationships([
      ["josef", "parent", "maly", "Z matriky."],
      ["maly", "child", "josef", "Z dopisu."],
      ["josef", "Parent", "maly", "Z matriky."],
      ["josef", "parent", "maly", " "],
    ])
    await migrate()

    const note = "Z matriky.\nZ dopisu."
    assert.deepEqual(await readRelationships(), [
      ["josef", "parent", "maly", note],
      ["maly", "child", "josef", note],
    ])
    assert.deepEqual(await readRows("SELECT id FROM relationships"), [
      ["r0"],
      ["r1"],
    ])
  })

  it("moves what it cannot keep to the end of a person's note", async () => {
    await writeRelationships([
      ["josef", "kmotr", "marie"],
      ["maly", "Kmotr", "marie", "Podle křestního listu."],
      ["maly", "soused", "maly"],
      ["josef", "sibling", "josef"],
    ])
    await migrate()

    assert.deepEqual(await readRelationships(), [])
    assert.deepEqual(await readNotes(), [
      ["josef", "Vztah: sibling Josef Zkušební (josef)"],
      ["maly", "Vztah: soused Malý (maly)"],
      [
        "marie",
        "Podle matriky.\nVztah: kmotr Josef Zkušební (josef)\nVztah: Kmotr Malý (maly) — Podle křestního listu.",
      ],
    ])
  })

  it("does not stop at two people who are each other's parents", async () => {
    await writeRelationships([
      ["josef", "parent", "marie"],
      ["marie", "parent", "josef"],
    ])
    await migrate()

    assert.deepEqual(await readRelationships(), [
      ["josef", "child", "marie", null],
      ["josef", "parent", "marie", null],
      ["marie", "child", "josef", null],
      ["marie", "parent", "josef", null],
    ])
  })

  it("goes down to types it recognises on the way up again", async () => {
    await writeRelationships([
      ["josef", "PARENT", "maly", "Z matriky."],
      ["josef", "spouse", "marie"],
      ["marie", "kmotra", "maly"],
    ])
    await migrate()
    const relationships = await readRelationships()
    const notes = await readNotes()

    await connection.database.migrate(migrations, {
      direction: "down",
      to: MIGRATION,
    })
    assert.deepEqual(
      await readRows(
        `SELECT source_person_id, relationship_types.name, target_person_id, note
         FROM relationships JOIN relationship_types ON relationship_types.id = type_id
         ORDER BY source_person_id, target_person_id`
      ),
      relationships
    )

    await migrate()
    assert.deepEqual(await readRelationships(), relationships)
    assert.deepEqual(await readNotes(), notes)
  })
})

describe("a relationship in the database", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    const migrations = await loadMigrations("db/migrations")
    await connection.database.migrate(migrations, { to: MIGRATION })
    await run(
      `INSERT INTO persons (id, last_name, created_at, updated_at) VALUES
        ('josef', 'Zkušební', '${NOW}', '${NOW}'), ('marie', 'Zkušební', '${NOW}', '${NOW}')`
    )
  })

  afterEach(() => connection.close())

  const run = (sql: string) => connection.database.exec(rawSql(sql))

  const write = (...rows: [string, string, string][]) =>
    run(
      `INSERT INTO relationships
         (id, source_person_id, type, target_person_id, created_at, updated_at)
       VALUES ${rows
         .map(
           ([source, type, target]) =>
             `(lower(hex(randomblob(12))), '${source}', '${type}', '${target}', '${NOW}', '${NOW}')`
         )
         .join(", ")}`
    )

  const writeParent = () =>
    write(["josef", "parent", "marie"], ["marie", "child", "josef"])

  async function count() {
    const { rows = [] } = await run("SELECT id FROM relationships")
    return rows.length
  }

  it("has a type the app knows", async () => {
    await assert.rejects(async () =>
      write(["josef", "kmotr", "marie"], ["marie", "kmotr", "josef"])
    )
  })

  it("is never of a person to themselves", async () => {
    await assert.rejects(async () => write(["josef", "sibling", "josef"]))
  })

  it("is never there twice", async () => {
    await writeParent()
    await assert.rejects(async () => writeParent())
    assert.equal(await count(), 2)
  })

  it("is never there from one side only", async () => {
    await assert.rejects(async () => write(["josef", "parent", "marie"]))
    await assert.rejects(async () =>
      write(["josef", "parent", "marie"], ["marie", "sibling", "josef"])
    )
    assert.equal(await count(), 0)
  })

  it("does not change from one side only", async () => {
    await writeParent()
    await assert.rejects(async () =>
      run("UPDATE relationships SET type = 'sibling' WHERE type = 'parent'")
    )
  })

  it("goes with either of its rows, and with either of the two", async () => {
    await writeParent()
    await run("DELETE FROM relationships WHERE type = 'child'")
    assert.equal(await count(), 0)

    await writeParent()
    await run("DELETE FROM persons WHERE id = 'marie'")
    assert.equal(await count(), 0)
  })
})