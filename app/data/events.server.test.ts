import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { NOVOTNY_FAMILY } from "../fake/novotny-family.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { migrateDatabase, openDatabase } from "./database.server.ts"
import { listEvents } from "./events.server.ts"

describe("the list of events", () => {
  it("names an event by its type and its owners when it has no name", async () => {
    const { close, database } = openDatabase(":memory:")
    await migrateDatabase(database)
    await writeArchive(database, NOVOTNY_FAMILY)
    const names = (await listEvents(database)).map(({ name }) => name)
    await close()

    // His mother is linked to it too, and it is not hers.
    assert.ok(names.includes("Narození: Vojtěch Novotný"))
    assert.ok(names.includes("Sňatek: Marie Novotná, Josef Novotný"))
    assert.ok(names.includes("Rodinný sraz v Křeseticích"))
    assert.equal(names.length, NOVOTNY_FAMILY.events.length)
  })

  it("names one that is nobody's by its type alone", async () => {
    const { close, database } = openDatabase(":memory:")
    await migrateDatabase(database)
    await writeArchive(database, {
      ...NOVOTNY_FAMILY,
      events: [
        {
          date: "1934",
          persons: [],
          related: ["anna-novakova"],
          type: "birth",
        },
      ],
    })
    const [event] = await listEvents(database)
    await close()

    assert.equal(event?.name, "Narození")
  })
})