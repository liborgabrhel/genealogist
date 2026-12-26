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
import { findRelationship, type Relative } from "./relationships.server.ts"
import { findSiblingChanges } from "./sibling-changes.server.ts"
import { relationships } from "./tables.ts"

describe("the siblings changed by the deletion of a relationship", () => {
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

  const findChanges = async (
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
    const changes = await findSiblingChanges(database, relationship!)
    const tell = (siblings: Relative[]) =>
      siblings.map(({ id, type }) => `${id}: ${type}`)
    return (
      changes && {
        childId: changes.childId,
        lost: tell(changes.lost),
        changed: tell(changes.changed),
      }
    )
  }

  it("loses who shares no other parent, from both sides", async () => {
    await write({
      otec: [],
      matka: [],
      anna: ["otec", "matka"],
      jan: ["otec", "matka"],
      petr: ["otec"],
    })
    const withoutFather = {
      childId: "anna",
      lost: ["petr: sibling"],
      changed: [],
    }

    assert.deepEqual(await findChanges("otec", "parent", "anna"), withoutFather)
    assert.deepEqual(await findChanges("anna", "child", "otec"), withoutFather)
    assert.equal(await findChanges("matka", "parent", "anna"), null)
  })

  it("keeps who is written down as a sibling", async () => {
    await write({ otec: [], anna: ["otec"], jan: ["otec"] }, [
      ["jan", "sibling", "anna"],
    ])

    assert.equal(await findChanges("otec", "parent", "anna"), null)
  })

  it("makes a sibling of a half-sibling whose other parent goes", async () => {
    await write({
      otec: [],
      matka: [],
      jina: [],
      anna: ["otec", "matka"],
      jan: ["otec", "jina"],
    })

    assert.deepEqual(await findChanges("matka", "parent", "anna"), {
      childId: "anna",
      lost: [],
      changed: ["jan: sibling"],
    })
  })

  it("makes a half-sibling of a sibling who shared the parent that goes", async () => {
    await write({
      otec: [],
      matka: [],
      treti: [],
      anna: ["otec", "matka", "treti"],
      jan: ["otec", "matka"],
    })

    assert.deepEqual(await findChanges("matka", "parent", "anna"), {
      childId: "anna",
      lost: [],
      changed: ["jan: half-sibling"],
    })
  })

  it("loses the stepsiblings with the step-parent, or with their own parent", async () => {
    await write({ otec: [], macecha: [], anna: ["otec"], jan: ["macecha"] }, [
      ["macecha", "step-parent", "anna"],
    ])

    assert.deepEqual(await findChanges("macecha", "step-parent", "anna"), {
      childId: "anna",
      lost: ["jan: step-sibling"],
      changed: [],
    })
    assert.deepEqual(await findChanges("macecha", "parent", "jan"), {
      childId: "jan",
      lost: ["anna: step-sibling"],
      changed: [],
    })
  })

  it("changes nothing with a step-parent who joins nobody", async () => {
    await write({ otec: [], anna: ["otec"], jan: ["otec"] }, [
      ["otec", "step-parent", "jan"],
    ])

    assert.equal(await findChanges("otec", "step-parent", "jan"), null)
  })
})