import { setTimeout } from "node:timers/promises"
import * as assert from "remix/assert"
import { type Database } from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { type RelationshipType } from "../utils/public/relationship-types.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
  runTransaction,
} from "./database.server.ts"
import { deletePerson, restorePerson } from "./person-deletion.server.ts"
import {
  deleteRelationship,
  restoreRelationship,
} from "./relationship-deletion.server.ts"
import {
  createRelationships,
  findRelationship,
  removeRelationshipRows,
  rewriteRelationship,
} from "./relationships.server.ts"
import { keptChanges, persons, relationships } from "./tables.ts"

type Written = [
  relativeId: string,
  type: RelationshipType,
  personId: string,
  note?: string,
]

const LONG_AGO = "2020-01-01T00:00:00.000Z"

/** Of two changes in one millisecond nobody could tell which was first. */
const nextMoment = () => setTimeout(5)

describe("a deleted relationship", () => {
  let connection: OpenDatabase
  let database: Database

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    database = connection.database
    await migrateDatabase(database)
    await writeArchive(database, {
      ...EMPTY_ARCHIVE,
      persons: ["Adam", "Eva", "Jan", "Petr"].map((key) => ({
        key,
        firstName: key,
        lastName: "Zkušební",
        isAlive: false,
        parents: [],
      })),
    })
  })

  afterEach(() => connection.close())

  /** The first is the `type` of the last, whatever a form would say to it. */
  const relate = (...written: Written[]) =>
    runTransaction(database, (transaction) =>
      createRelationships(
        transaction,
        written.map(([relativeId, type, personId, note = null]) => ({
          personId,
          relativeId,
          type,
          note,
        }))
      )
    )

  /** The same, long before anything was deleted. */
  const relateLongAgo = async (...written: Written[]) => {
    await relate(...written)
    await database
      .query(relationships)
      .update({ created_at: LONG_AGO, updated_at: LONG_AGO })
  }

  const readRows = () => database.query(relationships).orderBy("id").all()

  /** Every relationship once, a parent and not a child. */
  const list = async () =>
    (await readRows())
      .filter(
        ({ source_person_id, target_person_id, type }) =>
          type === "parent" ||
          (type !== "child" && source_person_id < target_person_id)
      )
      .map(
        ({ source_person_id, target_person_id, type }) =>
          `${source_person_id} ${type} ${target_person_id}`
      )
      .toSorted()

  const findId = async ([relativeId, type, personId]: Written) =>
    (await database.findOne(relationships, {
      where: {
        source_person_id: relativeId,
        target_person_id: personId,
        type,
      },
    }))!.id

  const removeById = (id: string) =>
    runTransaction(database, (transaction) =>
      deleteRelationship(transaction, id)
    )
  const remove = async (...written: Written) =>
    (await removeById(await findId(written)))!.changeId
  const restore = (changeId: string) => restoreRelationship(database, changeId)

  const removePerson = async (id: string) =>
    (await runTransaction(database, (transaction) =>
      deletePerson(transaction, id)
    ))!.changeId
  const bringBack = async (changeId: string) =>
    (await runTransaction(database, (transaction) =>
      restorePerson(transaction, changeId)
    ))!

  it("comes back from both sides, with its note", async () => {
    await relate(["Adam", "parent", "Jan", "Z dopisu."])
    const before = await readRows()
    const id = await findId(["Adam", "parent", "Jan"])

    const deletion = await removeById(id)
    assert.deepEqual(deletion, {
      changeId: deletion!.changeId,
      id,
      note: "Z dopisu.",
      personId: "Jan",
      relativeId: "Adam",
      type: "parent",
    })
    assert.deepEqual(await readRows(), [])
    assert.equal(await database.query(persons).count(), 4)

    const restoration = await restore(deletion!.changeId)
    assert.equal(restoration!.outcome, "returned")
    assert.deepEqual(
      [restoration!.personId, restoration!.relativeId],
      ["Jan", "Adam"]
    )
    assert.equal(restoration!.people.get("Adam")!.first_name, "Adam")
    assert.deepEqual(await readRows(), before)
  })

  it("answers a second deletion and a second return like the first", async () => {
    await relate(["Adam", "parent", "Jan"])
    const before = await readRows()
    const id = await findId(["Adam", "parent", "Jan"])
    const otherId = await findId(["Jan", "child", "Adam"])

    const deletion = await removeById(id)
    assert.deepEqual(await removeById(id), deletion)
    // From the other side it is told by the other person.
    assert.deepEqual(await removeById(otherId), {
      changeId: deletion!.changeId,
      id: otherId,
      note: null,
      personId: "Adam",
      relativeId: "Jan",
      type: "child",
    })

    const restoration = await restore(deletion!.changeId)
    assert.deepEqual(await restore(deletion!.changeId), restoration)

    const next = await removeById(id)
    assert.notEqual(next!.changeId, deletion!.changeId)
    assert.deepEqual(await restore(deletion!.changeId), restoration)
    assert.deepEqual(await readRows(), before)
  })

  it("is final after an hour, and one that never was is not known", async () => {
    await relate(["Adam", "parent", "Jan"])
    const id = await findId(["Adam", "parent", "Jan"])
    const { changeId } = (await removeById(id))!
    await database.update(keptChanges, changeId, {
      created_at: new Date(Date.now() - 61 * 60 * 1000).toISOString(),
    })
    assert.equal(await restore(changeId), null)
    assert.equal(await removeById(id), null)
    assert.equal(await removeById("nothing"), null)
  })

  it("gives way to the same one written again", async () => {
    await relate(["Adam", "parent", "Jan", "Z dopisu."])
    const changeId = await remove("Adam", "parent", "Jan")
    await relate(["Adam", "parent", "Jan"])
    const rows = await readRows()

    assert.equal((await restore(changeId))!.outcome, "written-again")
    assert.deepEqual(await readRows(), rows)
  })

  it("waits for the one who has been deleted since, and comes back with them", async () => {
    await relate(["Adam", "parent", "Jan"])
    const before = await readRows()
    const changeId = await remove("Adam", "parent", "Jan")
    const personChange = await removePerson("Adam")

    const restoration = await restore(changeId)
    assert.equal(restoration!.outcome, "waiting")
    assert.deepEqual(restoration!.missingIds, ["Adam"])
    assert.equal(restoration!.people.get("Adam")!.first_name, "Adam")
    assert.deepEqual(await readRows(), [])

    assert.deepEqual((await bringBack(personChange)).clashingRelatives, [])
    assert.deepEqual(await readRows(), before)
    assert.equal((await restore(changeId))!.outcome, "returned")
  })

  it("is refused where somebody would be their own ancestor, and can be tried again", async () => {
    await relate(["Adam", "parent", "Jan", "Z dopisu."])
    const changeId = await remove("Adam", "parent", "Jan")
    await relate(["Jan", "parent", "Petr"], ["Petr", "parent", "Adam"])

    for (const _press of ["first", "second"]) {
      assert.equal((await restore(changeId))!.outcome, "circle")
      assert.deepEqual(await list(), ["Jan parent Petr", "Petr parent Adam"])
    }

    await remove("Petr", "parent", "Adam")
    assert.equal((await restore(changeId))!.outcome, "returned")
    const row = await database.find(
      relationships,
      await findId(["Adam", "parent", "Jan"])
    )
    assert.equal(row!.note, "Z dopisu.")
  })

  it("is refused where the two are partners in another way by now", async () => {
    await relate(["Adam", "spouse", "Eva"])
    const changeId = await remove("Adam", "spouse", "Eva")
    await relate(["Adam", "ex-spouse", "Eva"])

    const refused = await restore(changeId)
    assert.equal(refused!.outcome, "other-partnership")
    assert.equal(refused!.otherType, "ex-spouse")
    assert.deepEqual(await list(), ["Adam ex-spouse Eva"])
  })

  it("comes back into a circle and beside a partnership it was in before", async () => {
    await relateLongAgo(
      ["Adam", "parent", "Jan"],
      ["Jan", "parent", "Petr"],
      ["Petr", "parent", "Adam"],
      ["Adam", "spouse", "Eva"],
      ["Adam", "ex-partner", "Eva"]
    )
    const before = await readRows()
    for (const written of [
      ["Adam", "parent", "Jan"],
      ["Adam", "spouse", "Eva"],
    ] as Written[]) {
      const changeId = await remove(...written)
      assert.equal((await restore(changeId))!.outcome, "returned")
      await nextMoment()
    }
    const personChange = await removePerson("Adam")
    assert.deepEqual((await bringBack(personChange)).clashingRelatives, [])
    assert.deepEqual(await readRows(), before)
  })

  it("is told as the archive has it, and tried no more, once it was brought back", async () => {
    await relate(["Adam", "parent", "Jan"])
    const id = await findId(["Adam", "parent", "Jan"])
    const changeId = await remove("Adam", "parent", "Jan")
    await restore(changeId)
    const stored = (await findRelationship(database, id))!
    await runTransaction(database, async (transaction) => {
      await removeRelationshipRows(transaction, stored)
      await rewriteRelationship(transaction, { ...stored, type: "step-parent" })
    })
    assert.equal((await restore(changeId))!.type, "step-parent")

    await relate(["Jan", "sibling", "Petr"])
    const sibling = await remove("Jan", "sibling", "Petr")
    await relate(["Jan", "sibling", "Petr"])
    assert.equal((await restore(sibling))!.outcome, "written-again")
    await remove("Jan", "sibling", "Petr")
    assert.equal(await restore(sibling), null)
  })

  it("comes back as a sibling who shares a parent by now", async () => {
    await relate(["Jan", "sibling", "Petr"])
    const changeId = await remove("Jan", "sibling", "Petr")
    await relate(["Adam", "parent", "Jan"], ["Adam", "parent", "Petr"])

    assert.equal((await restore(changeId))!.outcome, "returned")
  })

  describe("of a person who comes back", () => {
    it("is left out on both sides of a circle that has closed meanwhile", async () => {
      await relateLongAgo(
        ["Adam", "parent", "Jan"],
        ["Jan", "parent", "Petr"],
        ["Eva", "parent", "Jan"]
      )
      const changeId = await removePerson("Jan")
      await relate(["Petr", "parent", "Adam"])

      const restored = await bringBack(changeId)
      assert.deepEqual(
        restored.clashingRelatives
          .map(({ id, type }) => `${id} ${type}`)
          .toSorted(),
        ["Adam parent", "Petr child"]
      )
      assert.equal(restored.missingRelationships, 0)
      assert.deepEqual(await list(), ["Eva parent Jan", "Petr parent Adam"])

      const again = await bringBack(changeId)
      assert.equal(again.clashingRelatives.length, 2)
    })

    it("is told when it had waited for them, and gives way to what they had", async () => {
      await relate(["Adam", "parent", "Jan"])
      const changeId = await remove("Adam", "parent", "Jan")
      await relate(["Jan", "parent", "Adam"])
      const personChange = await removePerson("Adam")
      assert.equal((await restore(changeId))!.outcome, "waiting")

      const restored = await bringBack(personChange)
      assert.deepEqual(
        restored.clashingRelatives.map(({ id, type }) => [id, type]),
        [["Jan", "child"]]
      )
      assert.deepEqual(await list(), ["Jan parent Adam"])
    })

    it("closes no circle by a row that had waited and came back later", async () => {
      await relateLongAgo(["Adam", "parent", "Jan"], ["Petr", "parent", "Adam"])
      const waiting = await remove("Adam", "parent", "Jan")
      const adam = await removePerson("Adam")
      await restore(waiting)
      await relate(["Jan", "parent", "Petr"])
      const last = await remove("Jan", "parent", "Petr")

      await bringBack(adam)
      assert.deepEqual(await list(), ["Adam parent Jan", "Petr parent Adam"])
      assert.equal((await restore(last))!.outcome, "circle")
      assert.deepEqual(await list(), ["Adam parent Jan", "Petr parent Adam"])
    })

    it("closes no circle when it is forgotten that the two were never there together", async () => {
      const minutesAgo = (minutes: number) =>
        new Date(Date.now() - minutes * 60 * 1000).toISOString()

      await relateLongAgo(["Adam", "parent", "Jan"])
      const first = await remove("Adam", "parent", "Jan")
      await relate(["Jan", "parent", "Adam"])
      await database
        .query(relationships)
        .update({ created_at: minutesAgo(63), updated_at: minutesAgo(63) })
      const second = await remove("Jan", "parent", "Adam")
      await restore(first)
      const jan = await removePerson("Jan")
      assert.equal((await restore(second))!.outcome, "waiting")
      for (const [changeId, created, undone] of [
        // Its hour has passed, and with it what says that one was away while the other was there.
        [first, 64, 61],
        [second, 62, 9],
        [jan, 10, null],
      ] as const) {
        await database.update(keptChanges, changeId, {
          created_at: minutesAgo(created),
          undone_at: undone && minutesAgo(undone),
        })
      }

      assert.equal((await bringBack(jan)).clashingRelatives.length, 1)
      assert.deepEqual(await list(), ["Adam parent Jan"])
    })

    it("does not mind the order in which a circle from before comes back", async () => {
      await relateLongAgo(["Adam", "parent", "Jan"], ["Jan", "parent", "Adam"])
      const before = await readRows()
      const relationship = await remove("Adam", "parent", "Jan")
      await nextMoment()
      const adam = await removePerson("Adam")

      assert.equal((await restore(relationship))!.outcome, "waiting")
      assert.deepEqual((await bringBack(adam)).clashingRelatives, [])
      assert.deepEqual(await readRows(), before)
    })
  })
})