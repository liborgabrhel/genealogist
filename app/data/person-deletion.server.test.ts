import * as assert from "remix/assert"
import {
  and,
  type AnyTable,
  type Database,
  eq,
  getTableColumns,
  getTableName,
  rawSql,
} from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { NOVOTNY_FAMILY } from "../fake/novotny-family.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
  runTransaction,
} from "./database.server.ts"
import { correctEvent } from "./event-correction.server.ts"
import { findEvent } from "./event-record.server.ts"
import { findLifeEvents, saveLifeEvent } from "./life-events.server.ts"
import {
  deletePerson,
  restorePerson,
  summarizeDeletion,
} from "./person-deletion.server.ts"
import { startCleaning } from "./remove-expired-rows.server.ts"
import * as tables from "./tables.ts"

const JOSEF = "josef-novotny"
const MARIE = "marie-novotna"

describe("deleting a person", () => {
  let connection: OpenDatabase
  let database: Database

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    database = connection.database
    await migrateDatabase(database)
    await writeArchive(database, NOVOTNY_FAMILY)
  })

  afterEach(() => connection.close())

  const remove = (id: string) =>
    runTransaction(database, (transaction) => deletePerson(transaction, id))
  const restore = (changeId: string) =>
    runTransaction(database, (transaction) =>
      restorePerson(transaction, changeId)
    )

  /** Every row of the archive, without what is kept of the changes. */
  async function readArchive() {
    const archive: Record<string, string[]> = {}
    for (const table of Object.values<AnyTable>(tables)) {
      const name = getTableName(table)
      if (name.startsWith("kept_")) continue
      const columns = Object.keys(getTableColumns(table)).filter(
        (column) => column !== "content"
      )
      const { rows = [] } = await database.exec(
        rawSql(`SELECT ${columns.join(", ")} FROM ${name}`)
      )
      archive[name] = rows.map((row) => JSON.stringify(row)).toSorted()
    }
    return archive
  }

  it("takes back exactly what it did", async () => {
    const before = await readArchive()
    const summary = await summarizeDeletion(database, JOSEF)
    const deletion = await remove(JOSEF)
    const after = await readArchive()

    const removed = (table: string) =>
      before[table]!.length - after[table]!.length
    assert.equal(removed("persons"), 1)
    assert.equal(removed("relationships"), summary.relationships.length * 2)
    assert.equal(removed("events"), summary.deletedEvents.length)
    assert.equal(
      removed("person_events"),
      summary.deletedEvents.length + summary.keptEvents.length
    )
    assert.equal(removed("person_photos"), summary.photos)
    assert.equal(removed("person_documents"), summary.documents)
    for (const table of ["person_professions", "person_residences"]) {
      assert.ok(removed(table) > 0, table)
    }
    for (const table of ["photos", "documents", "professions", "residences"]) {
      assert.equal(removed(table), 0, table)
    }
    for (const some of Object.values(summary)) {
      assert.ok(typeof some === "number" ? some > 0 : some.length > 0)
    }

    assert.deepEqual(await restore(deletion!.changeId), {
      person: await database.find(tables.persons, JOSEF),
      missingRelationships: 0,
      missingRelatives: [],
      unnamedRelatives: 0,
      clashingRelatives: [],
      missingLinks: 0,
      hasClashingLinks: false,
    })
    assert.deepEqual(await readArchive(), before)
  })

  it("covers every table that points at what it deletes", async () => {
    const { rows = [] } = await database.exec(
      rawSql(
        `SELECT DISTINCT child.name AS child, link."table" AS parent
         FROM sqlite_schema child, pragma_foreign_key_list(child.name) link
         WHERE child.type = 'table'
           AND link."table" IN ('persons', 'events', 'relationships')
         ORDER BY 1, 2`
      )
    )
    // A new one here has to be deleted and kept in `deletePerson()` too, or a cascade loses its rows.
    assert.deepEqual(
      rows.map(({ child, parent }) => `${child} → ${parent}`),
      [
        "person_documents → persons",
        "person_events → events",
        "person_events → persons",
        "person_photos → persons",
        "person_professions → persons",
        "person_residences → persons",
        "relationships → persons",
        "relationships → relationships",
      ]
    )
  })

  it("keeps an event somebody else is linked to in any way", async () => {
    const event = await database.query(tables.events).first()
    await database.deleteMany(tables.personEvents, {
      where: { event_id: event!.id },
    })
    await database.createMany(tables.personEvents, [
      { person_id: JOSEF, event_id: event!.id, role: "own" },
      { person_id: MARIE, event_id: event!.id, role: null },
    ])

    await remove(JOSEF)
    assert.ok(await database.find(tables.events, event!.id))
    await remove(MARIE)
    assert.equal(await database.find(tables.events, event!.id), null)
  })

  it("names the relatives who were deleted since, and gives them back with them", async () => {
    const before = await readArchive()
    const josef = await remove(JOSEF)
    const marie = await remove(MARIE)

    const restored = await restore(josef!.changeId)
    assert.equal(restored!.missingRelationships, 1)
    assert.deepEqual(
      restored!.missingRelatives.map((relative) => relative.first_name),
      ["Marie"]
    )
    assert.deepEqual((await restore(marie!.changeId))!.missingRelatives, [])
    assert.deepEqual(await readArchive(), before)
  })

  it("brings back two persons from the last one to the first", async () => {
    const before = await readArchive()
    const josef = await remove(JOSEF)
    const marie = await remove(MARIE)

    await restore(marie!.changeId)
    await restore(josef!.changeId)
    assert.deepEqual(await readArchive(), before)
  })

  it("gives the relationship back however late the first of them came back", async () => {
    const before = await readArchive()
    const josef = await remove(JOSEF)
    const marie = await remove(MARIE)
    const age = (changeId: string, column: string, minutes: number) =>
      database.update(tables.keptChanges, changeId, {
        [column]: new Date(Date.now() - minutes * 60 * 1000).toISOString(),
      })

    await age(josef!.changeId, "created_at", 59)
    await restore(josef!.changeId)
    await age(josef!.changeId, "created_at", 65)
    await age(josef!.changeId, "undone_at", 6)
    await (await startCleaning(database)).stop()

    assert.equal((await restore(marie!.changeId))!.missingRelationships, 0)
    assert.deepEqual(await readArchive(), before)
  })

  it("does not give a shared birth or death to somebody who has another by now", async () => {
    const [josef, marie] = [JOSEF, MARIE]
    const own = await findLifeEvents(database, josef)
    // Twins who died together, which no form would refuse.
    await database.deleteMany(tables.personEvents, {
      where: and(eq("person_id", marie), eq("role", "own")),
    })
    await database.createMany(
      tables.personEvents,
      [own.birth!, own.death!].map(({ id }) => ({
        person_id: marie,
        event_id: id,
        role: "own" as const,
      }))
    )
    const first = await remove(josef)
    const second = await remove(marie)
    assert.equal((await restore(first!.changeId))!.missingLinks, 2)

    const date = {
      start: { precision: "year" as const, year: 1870 },
      end: null,
    }
    await saveLifeEvent(database, josef, "birth", null, { date })
    await database.update(tables.persons, josef, { is_alive: true })

    assert.equal((await restore(second!.changeId))!.missingLinks, 0)
    const { birth, death } = await findLifeEvents(database, josef)
    assert.deepEqual([birth!.date, death], [date, null])
    const twin = await findLifeEvents(database, marie)
    assert.deepEqual(
      [twin.birth!.id, twin.death!.id],
      [own.birth!.id, own.death!.id]
    )
  })

  it("does not give a second birth to somebody whose shared event became one meanwhile", async () => {
    const own = await findLifeEvents(database, JOSEF)
    const deletion = await remove(JOSEF)
    const wedding = (await findEvent(database, "svatba-novotnych"))!
    await correctEvent(database, wedding, { ...wedding, type: "Narození" })

    const restoration = (await restore(deletion!.changeId))!
    assert.equal(restoration.missingLinks, 1)
    assert.equal(restoration.hasClashingLinks, true)
    assert.deepEqual(await findLifeEvents(database, JOSEF), own)
  })

  it("comes back without what the archive has no longer", async () => {
    const [link] = await database
      .query(tables.personPhotos)
      .where({ person_id: JOSEF })
      .all()
    const deletion = await remove(JOSEF)
    await database.delete(tables.photos, link!.photo_id)

    assert.equal((await restore(deletion!.changeId))!.missingLinks, 1)
    const { rows } = await database.exec(rawSql("PRAGMA foreign_key_check"))
    assert.deepEqual(rows, [])
  })

  it("answers a second deletion and a second return like the first", async () => {
    const deletion = await remove(JOSEF)
    assert.equal((await remove(JOSEF))!.changeId, deletion!.changeId)

    const restored = await restore(deletion!.changeId)
    const archive = await readArchive()
    assert.deepEqual(await restore(deletion!.changeId), restored)
    assert.deepEqual(await readArchive(), archive)

    const next = await remove(JOSEF)
    assert.notEqual(next!.changeId, deletion!.changeId)
    assert.deepEqual(await restore(deletion!.changeId), restored)
    assert.deepEqual(await readArchive(), archive)
  })

  it("knows nothing of somebody who was never there", async () => {
    assert.equal(await remove("nobody"), null)
    assert.equal(await restore("nothing"), null)
  })

  it("is final after an hour", async () => {
    const deletion = await remove(JOSEF)
    await database.update(tables.keptChanges, deletion!.changeId, {
      created_at: new Date(Date.now() - 61 * 60 * 1000).toISOString(),
    })
    assert.equal(await restore(deletion!.changeId), null)
    assert.equal(await remove(JOSEF), null)
  })

  it("is final once the tables have changed", async () => {
    const deletion = await remove(JOSEF)
    await database.exec(rawSql("ALTER TABLE persons ADD COLUMN height INTEGER"))
    assert.equal(await restore(deletion!.changeId), null)
  })
})