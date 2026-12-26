import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { EMPTY_ARCHIVE, type FakePerson } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { migrateDatabase, openDatabase } from "./database.server.ts"
import { findPersonProfessions } from "./person-professions.server.ts"

const PERSON: FakePerson = {
  key: "jana",
  firstName: "Jana",
  lastName: "Zkušební",
  gender: "female",
  isAlive: true,
  parents: [],
}

describe("the professions of a person", () => {
  it("are their own, by name", async () => {
    const connection = openDatabase(":memory:")
    try {
      await migrateDatabase(connection.database)
      await writeArchive(connection.database, {
        ...EMPTY_ARCHIVE,
        persons: [
          { ...PERSON, professions: ["Učitelka", "Čalounice", "Dojička"] },
          { ...PERSON, key: "eva", professions: ["Kovářka"] },
          { ...PERSON, key: "petra" },
        ],
      })
      const find = (key: string) =>
        findPersonProfessions(connection.database, key)

      assert.deepEqual(await find("jana"), ["Čalounice", "Dojička", "Učitelka"])
      assert.deepEqual(await find("petra"), [])
    } finally {
      connection.close()
    }
  })
})