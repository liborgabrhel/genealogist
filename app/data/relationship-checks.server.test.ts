import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakeEvent,
} from "../fake/fake-archive.ts"
import { birth } from "../fake/fake-life.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { type RelationshipType } from "../utils/public/relationship-types.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { checkRelationship } from "./relationship-checks.server.ts"
import { persons } from "./tables.ts"

const TODAY = Temporal.PlainDate.from("2026-12-25")

describe("the checks of a relationship", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons with the keys of their parents. */
  const write = (
    parents: Record<string, string[]>,
    rest: Partial<FakeArchive> = {}
  ) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      ...rest,
      persons: Object.entries(parents).map(([key, parentKeys]) => ({
        key,
        lastName: key,
        gender: "female",
        isAlive: true,
        parents: parentKeys,
      })),
    })

  const check = async (
    personId: string,
    relativeId: string,
    type: RelationshipType
  ) => {
    const { database } = connection
    const person = (await database.find(persons, personId))!
    const relative = (await database.find(persons, relativeId))!
    return checkRelationship(database, { type }, person, relative, TODAY)
  }

  it("warn alike from the side of the child and of the parent", async () => {
    await write(
      { otec: [], matka: [], anna: ["otec", "matka"], dana: [] },
      {
        events: [birth("anna", "1960"), birth("dana", "1970")],
        relationships: [["dana", "step-parent", "anna"]],
      }
    )

    const { warnings } = await check("anna", "dana", "parent")
    assert.deepEqual(
      warnings.map(({ childId, kind, parentId }) => [kind, parentId, childId]),
      [
        ["younger-parent", "dana", "anna"],
        ["third-parent", "dana", "anna"],
      ]
    )
    const third = warnings.find(({ kind }) => kind === "third-parent")
    assert.ok(third?.kind === "third-parent")
    const knownIds = third.knownParents.map(({ id }) => id)
    assert.deepEqual(knownIds.toSorted(), ["matka", "otec"])
    assert.equal(third.canBeStep, false)
    assert.deepEqual((await check("dana", "anna", "child")).warnings, warnings)
    assert.deepEqual((await check("anna", "dana", "sibling")).warnings, [])
  })

  it("count only the siblings the child does not have yet", async () => {
    await write(
      {
        otec: [],
        matka: [],
        anna: ["matka"],
        bratr: ["matka", "otec"],
        sestra: ["otec"],
        dcera: ["otec"],
      },
      { relationships: [["dcera", "sibling", "anna"]] }
    )

    const notes = [
      { kind: "new-siblings", childId: "anna", siblingIds: ["sestra"] },
    ]
    assert.deepEqual((await check("anna", "otec", "parent")).notes, notes)
    assert.deepEqual((await check("otec", "anna", "child")).notes, notes)
  })

  it("know a wedding only when both are at the same one", async () => {
    const wedding = (event: Partial<FakeEvent>): FakeEvent => ({
      date: "1957",
      persons: [],
      type: "marriage",
      ...event,
    })
    await write(
      { anna: [], jiri: [], karel: [], dana: [] },
      {
        events: [
          wedding({ persons: ["anna", "jiri"] }),
          wedding({ persons: ["karel"] }),
          wedding({ persons: ["dana"], unrecorded: ["karel"] }),
          { date: "1950", persons: ["dana", "anna"], type: "moving" },
        ],
      }
    )

    const isMissing = async (one: string, other: string) =>
      (await check(one, other, "spouse")).notes.length > 0
    assert.equal(await isMissing("anna", "jiri"), false)
    assert.equal(await isMissing("dana", "karel"), false)
    assert.equal(await isMissing("anna", "karel"), true)
    assert.equal(await isMissing("anna", "dana"), true)
  })
})