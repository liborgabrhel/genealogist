import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { relationships } from "../../data/tables.ts"
import { EMPTY_ARCHIVE, type FakeEvent } from "../../fake/fake-archive.ts"
import { birth } from "../../fake/fake-life.ts"
import { writeArchive } from "../../fake/write-archive.server.ts"
import { type DateSpan, readDateSpan } from "../../utils/public/date-text.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"
import { writeWarningKey } from "../../utils/relationship-warnings.ts"
import { saveRelationship } from "./save-relationship.ts"

describe("saving a relationship", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons with the keys of their parents. */
  const write = (parents: Record<string, string[]>, events: FakeEvent[] = []) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      events,
      persons: Object.entries(parents).map(([key, parentKeys]) => ({
        key,
        lastName: key,
        isAlive: false,
        parents: parentKeys,
      })),
    })

  const save = (
    personId: string,
    relativeId: string,
    type: RelationshipType,
    confirmedWarnings?: string[]
  ) =>
    saveRelationship(
      connection.database,
      { personId, relativeId, type, note: "Zkouška" },
      confirmedWarnings
    )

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
    assert.deepEqual([...outcome.people.keys()], ["anna", "marie"])
    assert.deepEqual(outcome.notes, [])
    assert.deepEqual(await readRows(), [
      "anna child marie Zkouška",
      "marie parent anna Zkouška",
    ])
  })

  it("knows by name everybody its notes speak of", async () => {
    await write({ anna: [], marie: [], jan: ["marie"], eva: ["marie"] })

    const outcome = await save("anna", "marie", "parent")
    assert.ok(outcome.kind === "saved")
    assert.deepEqual(
      outcome.notes.map(({ kind }) => kind),
      ["new-siblings"]
    )
    assert.deepEqual([...outcome.people.keys()].toSorted(), [
      "anna",
      "eva",
      "jan",
      "marie",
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

  it("saves what is only unlikely once every warning is confirmed", async () => {
    await write({ jan: [], marie: [], anna: ["jan", "marie"], karel: [] }, [
      birth("anna", "1872"),
      birth("karel", "1902"),
    ])
    const rows = await readRows()

    const asked = await save("anna", "karel", "parent")
    assert.ok(asked.kind === "unconfirmed")
    const keys = asked.warnings.map(writeWarningKey)
    assert.equal(keys.length, 2)
    const half = await save("anna", "karel", "parent", keys.slice(1))
    assert.equal(half.kind, "unconfirmed")
    assert.deepEqual(await readRows(), rows)

    const saved = await save("anna", "karel", "parent", keys)
    assert.ok(saved.kind === "saved")
    assert.equal((await readRows()).length, rows.length + 2)
  })

  it("asks again about another person than the one confirmed", async () => {
    await write({ anna: [], karel: [], josef: [] }, [
      birth("anna", "1872"),
      birth("karel", "1902"),
      birth("josef", "1902"),
    ])

    const asked = await save("anna", "karel", "parent")
    assert.ok(asked.kind === "unconfirmed")
    const keys = asked.warnings.map(writeWarningKey)
    const other = await save("anna", "josef", "parent", keys)
    assert.equal(other.kind, "unconfirmed")
    assert.deepEqual(await readRows(), [])
  })

  it("cannot be confirmed when it cannot be true", async () => {
    await write({ anna: [], syn: ["anna"] }, [
      birth("anna", "1902"),
      birth("syn", "1930"),
    ])

    const rows = await readRows()

    const [parentBirth, childBirth] = ["1930", "1902"].map((year) =>
      readDateSpan(year)!
    ) as [DateSpan, DateSpan]
    const key = writeWarningKey({
      kind: "younger-parent",
      childId: "anna",
      parentId: "syn",
      parentBirth,
      childBirth,
      ages: { lowest: 0, highest: 0 },
    })
    const outcome = await save("anna", "syn", "parent", [key])
    assert.ok(outcome.kind === "unfit")
    assert.deepEqual(outcome.refusal, {
      reason: "cycle",
      line: ["anna", "syn"],
    })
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