import * as assert from "remix/assert"
import { rawSql } from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { findLives } from "../../data/person-lives.server.ts"
import { type NewPerson } from "../../data/persons.server.ts"
import { events, persons, relationships } from "../../data/tables.ts"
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

  describe("with a new person", () => {
    /** Somebody the archive does not have, born and dead when the test says so. */
    const describePerson = (
      firstName: string,
      dates: { birth?: string; death?: string } = {}
    ): NewPerson => {
      const toChange = (date?: string) =>
        date === undefined ? {} : { date: readDateSpan(date)! }
      return {
        firstName,
        lastName: "Nová",
        birthLastName: null,
        isAlive: false,
        gender: "female",
        nationality: null,
        ethnicity: null,
        religiousAffiliation: null,
        note: null,
        birth: toChange(dates.birth),
        death: toChange(dates.death),
        deathToRemove: null,
        eventsToConnect: [],
        eventsToCreate: [],
      }
    }

    const saveNew = (
      personId: string,
      newRelative: NewPerson,
      type: RelationshipType,
      confirmedWarnings?: string[]
    ) =>
      saveRelationship(
        connection.database,
        { personId, newRelative, type, note: "Zkouška" },
        confirmedWarnings
      )

    const readNames = async () => {
      const rows = await connection.database.query(persons).all()
      return rows
        .map(({ first_name, last_name }) => first_name ?? last_name)
        .toSorted()
    }

    it("writes the person and both sides", async () => {
      await write({ anna: [] })

      const outcome = await saveNew(
        "anna",
        describePerson("Marie", { birth: "1850" }),
        "parent"
      )
      assert.ok(outcome.kind === "saved")
      const { relativeId } = outcome
      assert.equal(outcome.people.get(relativeId)?.first_name, "Marie")
      assert.deepEqual(await readNames(), ["Marie", "anna"])
      assert.deepEqual(
        await readRows(),
        [
          `anna child ${relativeId} Zkouška`,
          `${relativeId} parent anna Zkouška`,
        ].toSorted()
      )
      const lives = await findLives(connection.database, [relativeId])
      assert.deepEqual(lives.get(relativeId)?.birth?.date, readDateSpan("1850"))
    })

    it("leaves nobody behind while a warning waits for its answer", async () => {
      await write({ anna: [] }, [birth("anna", "1872")])
      const marie = describePerson("Marie", { birth: "1902" })

      const asked = await saveNew("anna", marie, "parent")
      assert.ok(asked.kind === "unconfirmed")
      assert.deepEqual(
        asked.warnings.map(({ childId, kind, parentId }) => [
          kind,
          childId,
          parentId,
        ]),
        [["younger-parent", "anna", "new Marie Nová"]]
      )
      assert.deepEqual(await readNames(), ["anna"])
      assert.equal(await connection.database.query(events).count(), 1)

      const keys = asked.warnings.map(writeWarningKey)
      const other = describePerson("Jana", { birth: "1902" })
      assert.equal(
        (await saveNew("anna", other, "parent", keys)).kind,
        "unconfirmed"
      )
      const later = describePerson("Marie", { birth: "1903" })
      assert.equal(
        (await saveNew("anna", later, "parent", keys)).kind,
        "unconfirmed"
      )
      assert.equal((await saveNew("anna", marie, "parent", keys)).kind, "saved")
      assert.deepEqual(await readNames(), ["Marie", "anna"])
    })

    it("asks about a new parent of somebody who has two", async () => {
      await write({ jan: [], marie: [], anna: ["jan", "marie"] })

      const asked = await saveNew("anna", describePerson("Eva"), "parent")
      assert.ok(asked.kind === "unconfirmed")
      assert.deepEqual(
        asked.warnings.map(({ kind }) => kind),
        ["third-parent"]
      )
      assert.deepEqual(await readNames(), ["anna", "jan", "marie"])
    })

    it("refuses dates that cannot be true, and writes nobody", async () => {
      await write({ anna: [] })

      const outcome = await saveNew(
        "anna",
        describePerson("Marie", { birth: "1902", death: "1872" }),
        "sibling"
      )
      assert.ok(outcome.kind === "invalid")
      assert.deepEqual(Object.keys(outcome.errors), ["death.date"])
      assert.deepEqual(await readNames(), ["anna"])
    })

    it("writes nobody when the database refuses the relationship", async () => {
      await write({ anna: [] })
      await connection.database.exec(
        rawSql(
          `CREATE TRIGGER refuse_all BEFORE INSERT ON relationships
           BEGIN SELECT RAISE(ABORT, 'refused'); END`
        )
      )

      const { kind } = await saveNew("anna", describePerson("Marie"), "sibling")
      assert.equal(kind, "refused")
      assert.deepEqual(await readNames(), ["anna"])
    })

    it("writes nobody when the other one is gone", async () => {
      const outcome = await saveNew("anna", describePerson("Marie"), "parent")
      assert.equal(outcome.kind, "missing-person")
      assert.deepEqual(await readNames(), [])
    })
  })

  it("relates nobody to themselves", async () => {
    await write({ anna: [] })

    assert.equal((await save("anna", "anna", "sibling")).kind, "unfit")
  })
})