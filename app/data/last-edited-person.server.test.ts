import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE } from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { findLastEditedPersonId } from "./last-edited-person.server.ts"
import { persons } from "./tables.ts"

describe("the person edited last", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  it("is whose record was saved last, not who was added last", async () => {
    await writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: ["Adam", "Berta", "Cyril"].map((key) => ({
        key,
        firstName: key,
        lastName: "Zkušební",
        isAlive: false,
        parents: [],
      })),
    })
    await connection.database.update(persons, "Berta", {
      updated_at: "2999-01-01T00:00:00.000Z",
    })

    assert.equal(await findLastEditedPersonId(connection.database), "Berta")
  })

  it("is nobody in an empty archive", async () => {
    assert.equal(await findLastEditedPersonId(connection.database), undefined)
  })
})