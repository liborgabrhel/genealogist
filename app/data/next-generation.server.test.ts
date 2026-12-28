import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { createLargeArchive } from "../fake/large-archive.ts"
import { NOVOTNY_FAMILY } from "../fake/novotny-family.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { findNextGeneration } from "./next-generation.server.ts"
import { findRelatives } from "./relationships.server.ts"

describe("the next generation", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  for (const [name, archive] of [
    ["the family", NOVOTNY_FAMILY],
    ["the large archive", createLargeArchive()],
  ] as const) {
    it(`is the one everybody's relatives have, ${name}`, async () => {
      const { database } = connection
      await writeArchive(database, archive)
      const ids = archive.persons.map(({ key }) => key)
      const parents = await findNextGeneration(database, ids, "parent")
      const children = await findNextGeneration(database, ids, "child")
      const relatives = await findRelatives(database, ids)

      for (const id of ids) {
        assert.deepEqual(parents.get(id), relatives.get(id)!.parents)
        assert.deepEqual(children.get(id), relatives.get(id)!.children)
      }
    })
  }

  it("asks for nobody when there is nobody", async () => {
    const { database } = connection
    assert.equal((await findNextGeneration(database, [], "parent")).size, 0)
  })
})