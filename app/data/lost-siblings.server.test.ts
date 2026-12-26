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
import { findLostSiblings } from "./lost-siblings.server.ts"
import { findRelationship } from "./relationships.server.ts"
import { relationships } from "./tables.ts"

describe("the siblings lost with a parent", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons with the keys of their parents. */
  const write = (
    parents: Record<string, string[]>,
    written: FakeArchive["relationships"] = []
  ) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: Object.entries(parents).map(([key, parentKeys]) => ({
        key,
        lastName: key,
        isAlive: false,
        parents: parentKeys,
      })),
      relationships: written,
    })

  const findLost = async (
    relativeId: string,
    type: RelationshipType,
    personId: string
  ) => {
    const { database } = connection
    const row = await database.findOne(relationships, {
      where: {
        source_person_id: relativeId,
        target_person_id: personId,
        type,
      },
    })
    const relationship = await findRelationship(database, row!.id)
    const lost = await findLostSiblings(database, relationship!)
    return lost && [lost.childId, ...lost.siblings.map(({ id }) => id)]
  }

  it("finds who shares no other parent, from both sides", async () => {
    await write({
      otec: [],
      matka: [],
      anna: ["otec", "matka"],
      jan: ["otec", "matka"],
      petr: ["otec"],
    })

    assert.deepEqual(await findLost("otec", "parent", "anna"), ["anna", "petr"])
    assert.deepEqual(await findLost("anna", "child", "otec"), ["anna", "petr"])
    assert.equal(await findLost("matka", "parent", "anna"), null)
  })

  it("leaves out who is written down as a sibling", async () => {
    await write({ otec: [], anna: ["otec"], jan: ["otec"] }, [
      ["jan", "sibling", "anna"],
    ])

    assert.equal(await findLost("otec", "parent", "anna"), null)
  })

  it("finds nobody at another relationship", async () => {
    await write({ otec: [], anna: ["otec"], jan: ["otec"] }, [
      ["otec", "step-parent", "jan"],
    ])

    assert.equal(await findLost("otec", "step-parent", "jan"), null)
  })
})