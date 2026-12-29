import { setTimeout } from "node:timers/promises"
import * as assert from "remix/assert"
import { type Database } from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE, type FakeEvent } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
  runTransaction,
} from "./database.server.ts"
import { deleteEvent, restoreEvent } from "./event-deletion.server.ts"
import { saveLifeEvent } from "./life-events.server.ts"
import { findLives } from "./person-lives.server.ts"
import { deletePerson, restorePerson } from "./person-deletion.server.ts"
import { events, keptChanges, personEvents, persons } from "./tables.ts"

const EVENT = "event"
const NAMES = { adam: "Adam", eva: "Eva", jan: "Jan" }

const DEATH: FakeEvent = {
  date: "1950",
  persons: ["adam", "eva"],
  related: ["jan"],
  type: "death",
}
const REUNION: FakeEvent = {
  date: "1932",
  name: "Sraz",
  note: "Z dopisu.",
  persons: ["adam"],
  related: ["eva"],
  type: "Setkání",
  unrecorded: ["jan"],
}

const BIRTH: FakeEvent = {
  date: "1900",
  persons: ["adam", "eva"],
  type: "birth",
}
const BORN = { precision: "year", year: 1901 } as const

/** Of two changes in one millisecond nobody could tell which was first. */
const nextMoment = () => setTimeout(5)

describe("a deleted event", () => {
  let connection: OpenDatabase
  let database: Database

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    database = connection.database
    await migrateDatabase(database)
  })

  afterEach(() => connection.close())

  async function write(event: FakeEvent) {
    await writeArchive(database, {
      ...EMPTY_ARCHIVE,
      events: [{ ...event, key: EVENT }],
      persons: Object.entries(NAMES).map(([key, firstName]) => ({
        key,
        firstName,
        lastName: "Zkušební",
        isAlive: event.type !== "death" || !event.persons.includes(key),
        parents: [],
      })),
    })
    await nextMoment()
  }

  const readAll = async () => [
    await database.query(events).orderBy("id").all(),
    await database.query(personEvents).orderBy("person_id").all(),
    await database.query(persons).orderBy("id").all(),
  ]
  const readLinks = async () =>
    (
      await database
        .query(personEvents)
        .where({ event_id: EVENT })
        .orderBy("person_id")
        .all()
    ).map(({ person_id, role }) => [person_id, role])

  const remove = async () => {
    const deletion = await runTransaction(database, (transaction) =>
      deleteEvent(transaction, EVENT)
    )
    await nextMoment()
    return deletion!
  }
  const restore = (changeId: string) => restoreEvent(database, changeId)

  const removePerson = async (id: string) => {
    const deletion = await runTransaction(database, (transaction) =>
      deletePerson(transaction, id)
    )
    await nextMoment()
    return deletion!.changeId
  }
  const writeBirth = (id: string) =>
    saveLifeEvent(database, id, "birth", null, {
      date: { start: BORN, end: null },
    })

  const bringBack = (changeId: string) =>
    runTransaction(database, (transaction) =>
      restorePerson(transaction, changeId)
    )

  it("comes back with everybody in the role they had", async () => {
    await write(REUNION)
    const before = await readAll()
    const { changeId, event, withoutDeath } = await remove()
    assert.deepEqual(event, {
      name: "Sraz",
      owners: [{ id: "adam", name: "Adam Zkušební" }],
      typeName: "Setkání",
    })
    assert.deepEqual(withoutDeath, [])
    assert.deepEqual((await readAll()).slice(0, 2), [[], []])
    assert.deepEqual((await readAll())[2], before[2])

    const restoration = await restore(changeId)
    assert.equal(restoration!.outcome, "returned")
    assert.deepEqual(restoration!.linkedIds, ["adam", "eva", "jan"])
    assert.deepEqual(await readAll(), before)
  })

  it("answers a second deletion and a second return like the first", async () => {
    await write(DEATH)
    const deletion = await remove()
    assert.deepEqual(await remove(), deletion)
    const restoration = await restore(deletion.changeId)
    assert.deepEqual(await restore(deletion.changeId), restoration)

    // Deleted again it is another change, which the old way back leads to as well.
    await remove()
    assert.equal((await restore(deletion.changeId))!.outcome, "returned")
  })

  it("says who is left without a death, and marks nobody as living", async () => {
    await write(DEATH)
    await database.update(persons, "eva", { is_alive: true })
    const { withoutDeath } = await remove()
    assert.deepEqual(withoutDeath, [{ id: "adam", name: "Adam Zkušební" }])
    assert.equal((await database.find(persons, "adam"))!.is_alive, false)
  })

  it("does not come back to anybody who has another one by now, and can be tried again", async () => {
    await write(DEATH)
    const { changeId } = await remove()
    const date = {
      start: { precision: "year", year: 1960 },
      end: null,
    } as const
    await saveLifeEvent(database, "adam", "death", null, { date })
    await database.update(persons, "eva", {
      is_alive: true,
      updated_at: new Date().toISOString(),
    })
    const refused = {
      eventId: EVENT,
      key: "death",
      linkedIds: ["adam", "eva", "jan"],
      living: ["Eva Zkušební"],
      outcome: "refused",
      repeated: ["Adam Zkušební"],
    }
    assert.deepEqual(await restore(changeId), refused)
    assert.deepEqual(await readLinks(), [])

    await database.deleteMany(events, { where: { date: "1960-01-01" } })
    await database.update(persons, "eva", { is_alive: false })
    assert.equal((await restore(changeId))!.outcome, "returned")
  })

  it("does not mind a mark of the living that stood beside the death before", async () => {
    await write(DEATH)
    await database.update(persons, "eva", { is_alive: true })
    const { changeId } = await remove()
    assert.equal((await restore(changeId))!.outcome, "returned")
  })

  it("comes back without those who are gone, and they get it with their own return", async () => {
    await write(REUNION)
    const { changeId } = await remove()
    const eva = await removePerson("eva")
    const restoration = await restore(changeId)
    assert.deepEqual(
      restoration!.outcome === "returned" && restoration!.missing,
      { count: 1, names: ["Eva Zkušební"] }
    )
    assert.deepEqual(await readLinks(), [
      ["adam", "own"],
      ["jan", null],
    ])

    await bringBack(eva)
    assert.deepEqual(await readLinks(), [
      ["adam", "own"],
      ["eva", "related"],
      ["jan", null],
    ])
  })

  it("gets back somebody who was deleted before it", async () => {
    await write(REUNION)
    const eva = await removePerson("eva")
    const { changeId } = await remove()
    assert.equal((await bringBack(eva))!.missingLinks, 1)
    await restore(changeId)
    assert.equal((await readLinks()).length, 3)
  })

  it("waits for the first of them when nobody is in the archive", async () => {
    await write(REUNION)
    const { changeId } = await remove()
    const changes: string[] = []
    for (const id of ["adam", "eva", "jan"]) {
      changes.push(await removePerson(id))
    }
    assert.deepEqual(await restore(changeId), {
      eventId: EVENT,
      linkedIds: [],
      outcome: "nobody",
    })
    assert.equal(await database.find(events, EVENT), null)

    await bringBack(changes[2]!)
    assert.equal((await restore(changeId))!.outcome, "returned")
    assert.deepEqual(await readLinks(), [["jan", null]])
  })

  it("comes back when it had nobody", async () => {
    await write({ ...REUNION, persons: [], related: [], unrecorded: [] })
    const before = await readAll()
    const { changeId } = await remove()
    const restoration = await restore(changeId)
    assert.equal(restoration!.outcome, "returned")
    assert.deepEqual(restoration!.linkedIds, [])
    assert.deepEqual(await readAll(), before)
  })

  it("asks about those who were deleted before it too", async () => {
    await write(BIRTH)
    const eva = await removePerson("eva")
    const { changeId } = await remove()
    await bringBack(eva)
    await writeBirth("eva")
    const restoration = await restore(changeId)
    assert.equal(restoration!.outcome, "refused")
    assert.deepEqual(
      restoration!.outcome === "refused" && restoration!.repeated,
      ["Eva Zkušební"]
    )
  })

  it("does not give up the death of somebody who was marked as living before it was deleted again", async () => {
    await write(DEATH)
    const first = await remove()
    await database.update(persons, "eva", {
      is_alive: true,
      updated_at: new Date().toISOString(),
    })
    const eva = await removePerson("eva")
    assert.equal((await restore(first.changeId))!.outcome, "returned")
    const second = await remove()
    await bringBack(eva)

    const refused = await restore(second.changeId)
    assert.deepEqual(refused!.outcome === "refused" && refused!.living, [
      "Eva Zkušební",
    ])
    await database.update(persons, "eva", { is_alive: false })
    assert.equal((await restore(second.changeId))!.outcome, "returned")
    assert.deepEqual(await readLinks(), [
      ["adam", "own"],
      ["eva", "own"],
      ["jan", "related"],
    ])
  })

  it("does not come to somebody who had another birth when they were deleted", async () => {
    await write(BIRTH)
    const { changeId } = await remove()
    await writeBirth("eva")
    const eva = await removePerson("eva")
    assert.equal((await restore(changeId))!.outcome, "returned")
    await bringBack(eva)
    assert.deepEqual(await readLinks(), [["adam", "own"]])
    const lives = await findLives(database, ["eva"])
    assert.deepEqual(lives.get("eva")!.birth!.date.start, BORN)
  })

  it("is final after an hour, and unknown when it was never there", async () => {
    await write(REUNION)
    const { changeId } = await remove()
    await database
      .query(keptChanges)
      .update({ created_at: "2020-01-01T00:00:00.000Z" })
    assert.equal(await restore(changeId), null)
    assert.equal(await restore("nobody"), null)
    assert.equal(
      await runTransaction(database, (transaction) =>
        deleteEvent(transaction, EVENT)
      ),
      null
    )
  })
})