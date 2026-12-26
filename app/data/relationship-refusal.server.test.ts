import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE, type FakeArchive } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { type RelationshipType } from "../utils/public/relationship-types.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { findRefusal } from "./relationship-refusal.server.ts"
import { createRelationships } from "./relationships.server.ts"

describe("the reason a relationship is refused", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons with the keys of their parents. */
  const write = (
    parents: Record<string, string[]>,
    relationships: FakeArchive["relationships"] = []
  ) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: Object.entries(parents).map(([key, parentKeys]) => ({
        key,
        lastName: key,
        isAlive: false,
        parents: parentKeys,
      })),
      relationships,
    })

  const refuse = (
    personId: string,
    relativeId: string,
    type: RelationshipType
  ) => findRefusal(connection.database, { personId, relativeId, type })

  it("is the person themselves", async () => {
    await write({ anna: [] })
    assert.deepEqual(await refuse("anna", "anna", "partner"), {
      reason: "self",
    })
  })

  it("is a line from the oldest to the youngest, from either side", async () => {
    await write({ josef: [], anna: ["josef"], petr: ["anna"], eva: ["petr"] })

    const line = ["josef", "anna", "petr", "eva"]
    const cycle = { reason: "cycle", line }
    assert.deepEqual(await refuse("josef", "eva", "parent"), cycle)
    assert.deepEqual(await refuse("eva", "josef", "child"), cycle)
    assert.deepEqual(await refuse("josef", "anna", "parent"), {
      reason: "cycle",
      line: ["josef", "anna"],
    })
    // A grandchild can be adopted.
    assert.equal(await refuse("josef", "petr", "child"), undefined)
  })

  it("is the shortest line when there are more", async () => {
    // Two families in which Jan is on the shorter line, written after the longer one and before it.
    await write({
      josef: [],
      anna: ["josef"],
      jan: ["josef"],
      petr: ["anna"],
      eva: ["petr", "jan"],
      josef2: [],
      jan2: ["josef2"],
      anna2: ["josef2"],
      petr2: ["anna2"],
      eva2: ["jan2", "petr2"],
    })

    for (const line of [
      ["josef", "jan", "eva"],
      ["josef2", "jan2", "eva2"],
    ] as const) {
      const [ancestor, , descendant] = line
      const cycle = { reason: "cycle", line: [...line] }
      assert.deepEqual(await refuse(ancestor, descendant, "parent"), cycle)
      assert.deepEqual(await refuse(descendant, ancestor, "child"), cycle)
    }
  })

  it("is found in an archive that holds a cycle", async () => {
    await write({ anna: ["bedrich"], bedrich: ["cyril"], cyril: [], dana: [] })
    await connection.database.transaction((transaction) =>
      createRelationships(transaction, [
        { personId: "cyril", relativeId: "anna", type: "parent", note: null },
      ])
    )

    assert.deepEqual(await refuse("anna", "bedrich", "child"), {
      reason: "cycle",
      line: ["bedrich", "anna"],
    })
    assert.equal(await refuse("anna", "dana", "parent"), undefined)
  })

  it("is what the archive has already, any partner for any partner", async () => {
    await write({ matka: [], anna: ["matka"], bratr: ["matka"], jan: [] }, [
      ["jan", "ex-spouse", "anna"],
      ["jan", "sibling", "matka"],
    ])

    const duplicate = (type: RelationshipType, isDerived = false) => ({
      reason: "duplicate",
      type,
      isDerived,
    })
    assert.deepEqual(
      await refuse("anna", "matka", "parent"),
      duplicate("parent")
    )
    assert.deepEqual(
      await refuse("anna", "jan", "partner"),
      duplicate("ex-spouse")
    )
    assert.deepEqual(
      await refuse("matka", "jan", "sibling"),
      duplicate("sibling")
    )
    assert.deepEqual(
      await refuse("anna", "bratr", "sibling"),
      duplicate("sibling", true)
    )
  })

  it("is the kind of a sibling the parents tell already", async () => {
    await write(
      {
        otec: [],
        matka: [],
        macecha: [],
        anna: ["otec", "matka"],
        bratr: ["otec", "macecha"],
        jan: ["macecha"],
      },
      [["macecha", "step-parent", "anna"]]
    )

    assert.deepEqual(await refuse("anna", "bratr", "sibling"), {
      reason: "duplicate",
      type: "half-sibling",
      isDerived: true,
    })
    assert.deepEqual(await refuse("anna", "jan", "sibling"), {
      reason: "step-sibling",
    })
    assert.deepEqual(await refuse("jan", "anna", "sibling"), {
      reason: "step-sibling",
    })
    // Stepsiblings can marry.
    assert.equal(await refuse("anna", "jan", "spouse"), undefined)
  })
})