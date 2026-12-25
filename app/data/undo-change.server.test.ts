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
import {
  documents,
  keptChanges,
  personPhotos,
  persons,
  photos,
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
      { table: persons, earlier: { note: "Poznámka josef" } },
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
      { table: personPhotos, earlier: { person_id: JOSEF } },
    ])
    assert.deepEqual(await database.query(personPhotos).all(), [
      { person_id: MARIE, photo_id: "photo" },
    ])
  })

  it("refuses the content of a file, and changes nothing then", async () => {
    const photo = (await database.find(photos, "photo"))!
    await assert.rejects(change((kept) => kept.remove(photos, [photo])))

    assert.ok(await database.find(photos, "photo"))
    assert.equal(await database.query(keptChanges).count(), 0)
    assert.equal(await database.query(documents).count(), 0)
  })
})