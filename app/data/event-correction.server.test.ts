import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE, type FakeEvent } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { readDateSpan, writeDateSpan } from "../utils/public/date-text.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import {
  correctEvent,
  type EventCorrection,
} from "./event-correction.server.ts"
import { findEvent } from "./event-record.server.ts"
import { findEventSummary } from "./event-summary.server.ts"
import { events, personEvents, persons } from "./tables.ts"

const LONG_AGO = "2020-01-01T00:00:00.000Z"

describe("correcting an event", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Writes the one event of the archive and returns its id. */
  async function write(event: FakeEvent): Promise<string> {
    const { database } = connection
    await writeArchive(database, {
      ...EMPTY_ARCHIVE,
      events: [event],
      persons: ["anna", "karel", "eva"].map((key) => ({
        key,
        firstName: key,
        lastName: "Zkušební",
        isAlive: event.type !== "death" || !event.persons.includes(key),
        parents: [],
      })),
    })
    await database.query(events).update({ updated_at: LONG_AGO })
    await database.query(persons).update({ updated_at: LONG_AGO })
    return (await database.query(events).first())!.id
  }

  async function correct(id: string, change: Partial<EventCorrection>) {
    const recorded = (await findEvent(connection.database, id))!
    return correctEvent(connection.database, recorded, {
      ...recorded,
      type: recorded.type.name,
      ...change,
    })
  }

  const readLinks = async () =>
    (
      await connection.database.query(personEvents).orderBy("person_id").all()
    ).map(({ person_id, role }) => [person_id, role])

  const readPeople = async () =>
    (await connection.database.query(persons).orderBy("id").all()).map(
      ({ id, is_alive, updated_at }) => [id, is_alive, updated_at !== LONG_AGO]
    )

  it("has the persons in the order of Czech names, as every list of them", async () => {
    const id = await write({
      date: "1932",
      persons: ["anna", "karel", "eva"],
      type: "marriage",
    })
    const { database } = connection
    await database.update(persons, "anna", { last_name: "Zeman" })
    await database.update(persons, "karel", { last_name: "Čapek" })
    await database.update(persons, "eva", { last_name: "Novák" })
    const order = ["karel", "eva", "anna"]
    assert.deepEqual((await findEvent(database, id))!.ownerIds, order)
    const { owners } = (await findEventSummary(database, id))!
    assert.deepEqual(
      owners.map((owner) => owner.id),
      order
    )
  })

  it("writes everything it is told, the description of an older one too", async () => {
    const id = await write({
      date: "1940",
      description: "Starší popis",
      name: "Sraz",
      persons: ["anna"],
      place: "Kolín",
      type: "Sraz",
    })

    await correct(id, {
      date: readDateSpan("6. 1941–1943")!,
      description: "Opravený popis",
      name: null,
      note: "Podle dopisu",
      place: null,
      type: "Svatba tety",
    })
    const event = (await findEvent(connection.database, id))!
    assert.equal(writeDateSpan(event.date), "6. 1941 – 1943")
    assert.equal(event.description, "Opravený popis")
    assert.equal(event.name, null)
    assert.equal(event.note, "Podle dopisu")
    assert.equal(event.place, null)
    assert.deepEqual(event.type, { key: null, name: "Svatba tety" })
  })

  it("leaves a description it is not told of", async () => {
    const id = await write({
      date: "1940",
      description: "Starší popis",
      persons: ["anna"],
      type: "Sraz",
    })

    await correct(id, { description: undefined, place: "Kolín" })
    const event = (await findEvent(connection.database, id))!
    assert.equal(event.description, "Starší popis")
    assert.equal(event.place, "Kolín")
  })

  it("links, places and takes away, and leaves whoever is not placed", async () => {
    const id = await write({
      date: "1940",
      persons: ["anna"],
      type: "Sraz",
      unrecorded: ["eva", "karel"],
    })

    await correct(id, { place: "Kolín" })
    assert.deepEqual(await readLinks(), [
      ["anna", "own"],
      ["eva", null],
      ["karel", null],
    ])

    await correct(id, {
      ownerIds: ["eva"],
      relatedIds: ["anna"],
      unplacedIds: ["karel"],
    })
    assert.deepEqual(await readLinks(), [
      ["anna", "related"],
      ["eva", "own"],
      ["karel", null],
    ])

    await correct(id, {
      ownerIds: ["karel"],
      relatedIds: [],
      unplacedIds: [],
    })
    assert.deepEqual(await readLinks(), [["karel", "own"]])
  })

  it("is an edit of the event also when only a link has changed", async () => {
    const id = await write({ date: "1940", persons: ["anna"], type: "Sraz" })

    await correct(id, { relatedIds: ["eva"] })
    const event = await connection.database.find(events, id)
    assert.notEqual(event!.updated_at, LONG_AGO)
  })

  it("takes the mark of the living from those whose death it becomes", async () => {
    const id = await write({ date: "1940", persons: ["anna"], type: "Sraz" })

    const left = await correct(id, { relatedIds: ["eva"], type: "death" })
    assert.deepEqual(left, [])
    assert.deepEqual(await readPeople(), [
      ["anna", false, true],
      ["eva", true, false],
      ["karel", true, false],
    ])
  })

  it("names those who have lost their death and does not mark them as living", async () => {
    const id = await write({
      date: "1940",
      persons: ["anna", "karel"],
      type: "death",
    })

    assert.deepEqual(await correct(id, { place: "Kolín" }), [])
    assert.deepEqual(
      await correct(id, { ownerIds: ["karel"], relatedIds: ["anna"] }),
      ["anna"]
    )
    assert.deepEqual(await correct(id, { type: "Pohřeb" }), ["karel"])
    assert.deepEqual(await readPeople(), [
      ["anna", false, false],
      ["eva", true, false],
      ["karel", false, false],
    ])
  })
})