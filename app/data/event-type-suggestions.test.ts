import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { EMPTY_ARCHIVE } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { migrateDatabase, openDatabase } from "./database.server.ts"
import { listEventTypeSuggestions } from "./event-types.server.ts"
import { newRow } from "./new-row.ts"
import { eventTypes } from "./tables.ts"

describe("the types offered for an event", () => {
  it("stand by their use, and those nobody uses only when the archive knows them", async (testContext) => {
    const connection = openDatabase(":memory:")
    testContext.after(() => connection.close())
    await migrateDatabase(connection.database)
    const read = async () =>
      (await listEventTypeSuggestions(connection.database)).map(
        ({ name, useCount }) => `${name} ${useCount}`
      )
    assert.deepEqual(await read(), [
      "Narození 0",
      "Úmrtí 0",
      "Sňatek 0",
      "Rozvod 0",
      "Stěhování 0",
    ])

    await writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      events: ["Křest", "marriage", "Vzdělání", "marriage", "Cesta"].map(
        (type) => ({ date: "", persons: [], type })
      ),
    })
    await connection.database.create(eventTypes, {
      ...newRow(),
      key: null,
      name: "Bez události",
    })
    assert.deepEqual(await read(), [
      "Sňatek 2",
      "Cesta 1",
      "Křest 1",
      "Vzdělání 1",
      "Narození 0",
      "Úmrtí 0",
      "Rozvod 0",
      "Stěhování 0",
    ])
  })
})