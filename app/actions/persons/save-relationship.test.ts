import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { relationships } from "../../data/tables.ts"
import { EMPTY_ARCHIVE } from "../../fake/fake-archive.ts"
import { writeArchive } from "../../fake/write-archive.server.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"
import { saveRelationship } from "./save-relationship.ts"

describe("saving a relationship", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons with the keys of their parents. */
  const write = (parents: Record<string, string[]>) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: Object.entries(parents).map(([key, parentKeys]) => ({
        key,
        lastName: key,
        isAlive: false,
        parents: parentKeys,
      })),
    })

  const save = (personId: string, relativeId: string, type: RelationshipType) =>
    saveRelationship(connection.database, {
      personId,
      relativeId,
      type,
      note: "Zkouška",
    })

  /** Every row as "source type target", with its note. */
  const readRows = async () => {
    const rows = await connection.database.query(relationships).all()
    return rows
      .map(
        ({ note, source_person_id: source, target_person_id: target, type }) =>
          [source, type, target, note].join(" ")
      )
      .toSorted()
  }

  it("writes both sides with the note", async () => {
    await write({ anna: [], marie: [] })

    const outcome = await save("anna", "marie", "parent")
    assert.ok(outcome.kind === "saved")
    assert.equal(outcome.person.id, "anna")
    assert.equal(outcome.relative.id, "marie")
    assert.deepEqual(await readRows(), [
      "anna child marie Zkouška",
      "marie parent anna Zkouška",
    ])
  })

  it("refuses what the two can no longer be to each other", async () => {
    await write({ anna: [], syn: ["anna"], dcera: ["anna"], jan: [] })
    await save("anna", "jan", "ex-spouse")
    const rows = await readRows()

    for (const [personId, relativeId, type] of [
      ["anna", "syn", "parent"],
      ["anna", "syn", "child"],
      ["syn", "dcera", "sibling"],
      ["anna", "jan", "spouse"],
    ] as const) {
      const { kind } = await save(personId, relativeId, type)
      assert.equal(kind, "unfit", `${relativeId} as ${type}`)
    }
    assert.deepEqual(await readRows(), rows)
  })

  it("tells which of the two has been deleted since", async () => {
    await write({ anna: [] })

    const withoutRelative = await save("anna", "marie", "parent")
    const withoutPerson = await save("marie", "anna", "child")
    assert.equal(withoutRelative.kind, "missing-relative")
    assert.equal(withoutPerson.kind, "missing-person")
    assert.deepEqual(await readRows(), [])
  })

  it("relates nobody to themselves", async () => {
    await write({ anna: [] })

    assert.equal((await save("anna", "anna", "sibling")).kind, "unfit")
  })
})