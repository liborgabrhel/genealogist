import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { type RelationshipType } from "../utils/public/relationship-types.ts"
import { findChangeRefusals } from "./change-refusals.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
  runTransaction,
} from "./database.server.ts"
import {
  createRelationships,
  findRelationship,
} from "./relationships.server.ts"
import { relationships } from "./tables.ts"

type Written = [relativeId: string, type: RelationshipType, personId: string]

describe("what a relationship cannot be changed to", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
    await writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: ["anna", "jan", "petr"].map((key) => ({
        key,
        lastName: key,
        isAlive: false,
        parents: [],
      })),
    })
  })

  afterEach(() => connection.close())

  /** Writes them all and asks about the first one. */
  const findRefusals = async (...written: Written[]) => {
    const { database } = connection
    await runTransaction(database, (transaction) =>
      createRelationships(
        transaction,
        written.map(([relativeId, type, personId]) => ({
          personId,
          relativeId,
          type,
          note: null,
        }))
      )
    )
    const [relativeId, type, personId] = written[0]!
    const row = await database.findOne(relationships, {
      where: {
        source_person_id: relativeId,
        target_person_id: personId,
        type,
      },
    })
    const relationship = await findRelationship(database, row!.id)
    const refusals = await findChangeRefusals(database, relationship!)
    return Object.fromEntries(refusals)
  }

  it("lets a parent become a child and anything else", async () => {
    assert.deepEqual(await findRefusals(["jan", "parent", "anna"]), {})
  })

  it("lets one kind of a partner become another", async () => {
    assert.deepEqual(await findRefusals(["jan", "spouse", "anna"]), {})
  })

  it("refuses what the two already are as well", async () => {
    const refusals = await findRefusals(
      ["jan", "parent", "anna"],
      ["jan", "step-parent", "anna"]
    )
    assert.deepEqual(refusals, {
      "step-parent": {
        reason: "duplicate",
        type: "step-parent",
        isDerived: false,
      },
    })
  })

  it("refuses every kind of a partner to those who are partners", async () => {
    const refusals = await findRefusals(
      ["jan", "step-parent", "anna"],
      ["jan", "ex-spouse", "anna"]
    )
    assert.deepEqual(Object.keys(refusals).toSorted(), [
      "ex-partner",
      "ex-spouse",
      "partner",
      "spouse",
    ])
  })

  it("refuses a sibling to those who share a parent", async () => {
    const refusals = await findRefusals(
      ["jan", "step-parent", "anna"],
      ["petr", "parent", "anna"],
      ["petr", "parent", "jan"]
    )
    assert.deepEqual(refusals, {
      sibling: { reason: "duplicate", type: "sibling", isDerived: true },
    })
  })

  it("refuses a sibling to those whom their parents make stepsiblings", async () => {
    // A child is never a stepsibling, so it shows only without the relationship that is to change.
    for (const type of ["child", "spouse"] as const) {
      const refusals = await findRefusals(
        ["jan", type, "anna"],
        ["petr", "step-parent", "anna"],
        ["petr", "parent", "jan"]
      )
      assert.deepEqual(refusals["sibling"], { reason: "step-sibling" }, type)
      await connection.database.query(relationships).delete()
    }
  })

  it("refuses a circle that goes through somebody else", async () => {
    const refusals = await findRefusals(
      ["jan", "child", "anna"],
      ["petr", "child", "anna"],
      ["jan", "child", "petr"]
    )
    assert.deepEqual(refusals["parent"], {
      reason: "cycle",
      line: ["anna", "petr", "jan"],
    })
  })
})