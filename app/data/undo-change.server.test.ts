import * as assert from "remix/assert"
import { type Database } from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
  runTransaction,
} from "./database.server.ts"
import { keepChange, type KeptChange } from "./kept-changes.server.ts"
import { newRow } from "./new-row.ts"
import { createRelationships } from "./relationships.server.ts"
import {
  documents,
  events,
  eventTypes,
  keptChanges,
  personPhotos,
  persons,
  photos,
  relationships,
} from "./tables.ts"
import { undoChange } from "./undo-change.server.ts"

const JOSEF = "josef"
const MARIE = "marie"

describe("a change that is kept", () => {
  let connection: OpenDatabase
  let database: Database

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    database = connection.database
    await migrateDatabase(database)
    for (const id of [JOSEF, MARIE]) {
      await database.create(persons, {
        ...newRow(),
        id,
        last_name: "Zkušební",
        note: `Poznámka ${id}`,
        is_alive: false,
      })
    }
    const photo = { alt_text: null, description: null, type_id: null }
    await database.create(photos, {
      ...newRow(),
      ...photo,
      id: "photo",
      name: "Fotka",
      file_name: "photo.png",
      content_type: "image/png",
      note: null,
      content: new Uint8Array([1]),
    })
    await database.create(personPhotos, { person_id: JOSEF, photo_id: "photo" })
  })

  afterEach(() => connection.close())

  const change = (run: (change: KeptChange) => Promise<void>) =>
    runTransaction(database, async (transaction) => {
      const kept = await keepChange(transaction, "person-deletion")
      await run(kept)
      return kept.id
    })

  const undo = (id: string) =>
    runTransaction(database, async (transaction) =>
      undoChange(transaction, (await transaction.find(keptChanges, id))!)
    )

  const find = async (id: string) => (await database.find(persons, id))!

  async function createEvent(typeId: string) {
    const row = newRow()
    await database.create(events, {
      ...row,
      name: null,
      description: null,
      type_id: typeId,
      date: null,
      date_precision: "unknown",
      end_date: null,
      end_date_precision: null,
      place: null,
      note: null,
    })
    return (await database.find(events, row.id))!
  }

  it("gives a row the values it had", async () => {
    const josef = await find(JOSEF)
    const id = await change(async (kept) => {
      await kept.update(persons, josef, { note: "Jiná", is_alive: true })
      const changed = { ...josef, note: "Jiná", is_alive: true }
      await kept.update(persons, changed, { note: null })
    })
    assert.equal((await find(JOSEF)).note, null)

    assert.deepEqual(await undo(id), [])
    assert.deepEqual(await find(JOSEF), josef)
  })

  it("leaves a value somebody has corrected since, and says so", async () => {
    const josef = await find(JOSEF)
    const id = await change((kept) =>
      kept.update(persons, josef, { note: "Jiná" })
    )
    await database.update(persons, JOSEF, { note: "Opravená" })

    assert.deepEqual(await undo(id), [
      {
        table: persons,
        earlier: { note: "Poznámka josef" },
        outcome: "replaced",
      },
    ])
    assert.equal((await find(JOSEF)).note, "Opravená")
  })

  it("does not mind a correction of what it has not changed", async () => {
    const josef = await find(JOSEF)
    const id = await change((kept) =>
      kept.update(persons, josef, { note: "Jiná" })
    )
    await database.update(persons, JOSEF, { nationality: "česká" })

    assert.deepEqual(await undo(id), [])
    const { nationality, note } = await find(JOSEF)
    assert.deepEqual([nationality, note], ["česká", "Poznámka josef"])
  })

  it("moves a link to somebody else and back, as joining two records does", async () => {
    const josef = await find(JOSEF)
    const link = { person_id: JOSEF, photo_id: "photo" }
    const id = await change(async (kept) => {
      await kept.update(personPhotos, link, { person_id: MARIE })
      await kept.remove(persons, [josef])
    })
    assert.deepEqual(await database.query(personPhotos).all(), [
      { person_id: MARIE, photo_id: "photo" },
    ])

    assert.deepEqual(await undo(id), [])
    assert.deepEqual(await database.query(personPhotos).all(), [link])
    assert.deepEqual(await find(JOSEF), josef)
  })

  it("leaves a moved link where it is when its first owner is gone", async () => {
    const link = { person_id: JOSEF, photo_id: "photo" }
    const id = await change((kept) =>
      kept.update(personPhotos, link, { person_id: MARIE })
    )
    await database.delete(persons, JOSEF)

    assert.deepEqual(await undo(id), [
      {
        table: personPhotos,
        earlier: { person_id: JOSEF },
        outcome: "waiting",
      },
    ])
    assert.deepEqual(await database.query(personPhotos).all(), [
      { person_id: MARIE, photo_id: "photo" },
    ])
  })

  it("lets what somebody wrote stand, whatever is taken back after it", async () => {
    const josef = await find(JOSEF)
    const first = await change((kept) =>
      kept.update(persons, josef, { note: "Jiná" })
    )
    await database.update(persons, JOSEF, { note: "Opravená" })
    await undo(first)
    await database.update(persons, JOSEF, { note: "Jiná" })

    const marie = await find(MARIE)
    await undo(await change((kept) => kept.remove(persons, [marie])))
    assert.equal((await find(JOSEF)).note, "Jiná")
  })

  it("leaves out a row whose name another one has taken", async () => {
    const type = { ...newRow(), name: "Svatba", key: null }
    await database.create(eventTypes, type)
    const id = await change((kept) => kept.remove(eventTypes, [type]))
    await database.create(eventTypes, { ...type, id: "another" })

    const { created_at, updated_at, ...rest } = type
    assert.deepEqual(await undo(id), [
      {
        table: eventTypes,
        earlier: { ...rest, created_at, updated_at },
        outcome: "replaced",
      },
    ])
    assert.equal(await database.find(eventTypes, type.id), null)
  })

  it("keeps what comes back, when an older change has nothing to give it", async () => {
    const [old, joined] = ["Svatba", "Obřad"].map((name) => ({
      ...newRow(),
      name,
      key: null,
    }))
    await database.createMany(eventTypes, [old!, joined!])
    const event = await createEvent(old!.id)
    const joining = await change(async (kept) => {
      await kept.update(events, event, { type_id: joined!.id })
      await kept.remove(eventTypes, [old!])
    })
    await database.create(eventTypes, { ...old!, id: "another" })
    await undo(joining)

    const row = (await database.find(events, event.id))!
    const deletion = await change((kept) => kept.remove(events, [row]))
    assert.deepEqual(await undo(deletion), [])
    assert.deepEqual(await database.find(events, event.id), row)
  })

  it("gives a moved link back once the person it went to is back", async () => {
    const link = { person_id: JOSEF, photo_id: "photo" }
    const joining = await change((kept) =>
      kept.update(personPhotos, link, { person_id: MARIE })
    )
    const marie = await find(MARIE)
    const deletion = await change(async (kept) => {
      await kept.remove(personPhotos, [{ ...link, person_id: MARIE }])
      await kept.remove(persons, [marie])
    })

    assert.equal((await undo(joining)).length, 1)
    await undo(deletion)
    assert.deepEqual(await database.query(personPhotos).all(), [link])
  })

  it("does not take a row that was moved on for a lost one", async () => {
    const marie = await find(MARIE)
    const karel = { ...marie, id: "karel" }
    await database.create(persons, karel)
    await runTransaction(database, (transaction) =>
      createRelationships(transaction, [
        { personId: MARIE, relativeId: "karel", type: "sibling", note: null },
      ])
    )
    const siblings = await database.query(relationships).all()
    const link = { person_id: JOSEF, photo_id: "photo" }
    const joining = await change((kept) =>
      kept.update(personPhotos, link, { person_id: MARIE })
    )
    const firstDeletion = await change(async (kept) => {
      await kept.remove(personPhotos, [{ ...link, person_id: MARIE }])
      await kept.remove(relationships, siblings)
      await kept.remove(persons, [marie])
    })
    const secondDeletion = await change((kept) => kept.remove(persons, [karel]))
    await undo(joining)

    const leftOut = await undo(firstDeletion)
    assert.deepEqual(
      leftOut.map(({ table }) => table),
      [relationships, relationships]
    )
    await undo(secondDeletion)
    assert.deepEqual(await database.query(personPhotos).all(), [link])
    assert.equal(await database.query(relationships).count(), 2)
  })

  it("leaves a row it changed twice as it is when what it pointed at is gone", async () => {
    const [first, second] = ["Křest", "Biřmování"].map((name) => ({
      ...newRow(),
      name,
      key: null,
    }))
    await database.createMany(eventTypes, [first!, second!])
    const event = await createEvent(first!.id)
    const id = await change(async (kept) => {
      await kept.update(events, event, { type_id: second!.id })
      const changed = { ...event, type_id: second!.id }
      await kept.update(events, changed, { note: "Jiná" })
    })
    await database.delete(eventTypes, first!.id)

    assert.equal((await undo(id)).length, 2)
    const { note, type_id } = (await database.find(events, event.id))!
    assert.deepEqual([type_id, note], [second!.id, "Jiná"])
  })

  it("refuses the content of a file, and changes nothing then", async () => {
    const photo = (await database.find(photos, "photo"))!
    await assert.rejects(change((kept) => kept.remove(photos, [photo])))

    assert.ok(await database.find(photos, "photo"))
    assert.equal(await database.query(keptChanges).count(), 0)
    assert.equal(await database.query(documents).count(), 0)
  })
})