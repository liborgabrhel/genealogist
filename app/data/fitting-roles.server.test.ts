import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE, type FakeArchive } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { RELATIONSHIP_TYPES } from "../utils/public/relationship-types.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { findFittingRoles } from "./fitting-roles.server.ts"
import { createRelationships } from "./relationships.server.ts"

describe("the roles that fit", () => {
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

  /** What somebody can no longer become to the person. */
  const findRefused = async (personId: string) => {
    const roles = await findFittingRoles(connection.database, personId)
    return Object.fromEntries(
      [...roles].map(([id, fitting]) => [
        id,
        RELATIONSHIP_TYPES.filter((type) => !fitting.includes(type)),
      ])
    )
  }

  it("offers a stranger for everything and never the person", async () => {
    await write({ anna: [], cizinec: [] })

    assert.deepEqual(await findRefused("anna"), { cizinec: [] })
  })

  it("keeps the line from leading back to its start", async () => {
    await write({
      praotec: [],
      otec: ["praotec"],
      anna: ["otec"],
      syn: ["anna"],
      vnuk: ["syn"],
    })

    assert.deepEqual(await findRefused("anna"), {
      praotec: ["child"],
      otec: ["parent", "child"],
      syn: ["parent", "child"],
      vnuk: ["parent"],
    })
  })

  it("leaves out what is written already, a sibling by a shared parent too", async () => {
    await write({ matka: [], anna: ["matka"], bratr: ["matka"], jan: [] }, [
      ["jan", "ex-spouse", "anna"],
    ])

    const refused = await findRefused("anna")
    assert.deepEqual(refused["bratr"], ["sibling"])
    assert.deepEqual(refused["jan"], [
      "spouse",
      "ex-spouse",
      "partner",
      "ex-partner",
    ])
  })

  it("offers no stepsibling for a sibling", async () => {
    await write({ macecha: [], anna: [], jan: ["macecha"] }, [
      ["macecha", "step-parent", "anna"],
    ])

    assert.deepEqual((await findRefused("anna"))["jan"], ["sibling"])
  })

  it("comes to an end in an archive that holds a cycle", async () => {
    await write({ anna: ["bedrich"], bedrich: ["cyril"], cyril: [] })
    await connection.database.transaction((transaction) =>
      createRelationships(transaction, [
        { personId: "cyril", relativeId: "anna", type: "parent", note: null },
      ])
    )

    assert.deepEqual(await findRefused("anna"), {
      bedrich: ["parent", "child"],
      cyril: ["parent", "child"],
    })
  })
})