import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"

import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  runTransaction,
} from "./database.server.ts"
import { persons } from "./tables.ts"

describe("a transaction", () => {
  it("waits for another program, though it reads before it writes", async (testContext) => {
    const folder = mkdtempSync(join(tmpdir(), "genealogist-"))
    const path = join(folder, "test.sqlite")
    const { close, database } = openDatabase(path)
    const other = new DatabaseSync(path)
    testContext.after(async () => {
      other.close()
      await close()
      rmSync(folder, { recursive: true })
    })
    await migrateDatabase(database)
    // The wait blocks the only thread, so nothing here could let the lock go in the meantime.
    await database.exec("PRAGMA busy_timeout = 300")

    other.exec("BEGIN IMMEDIATE")
    const start = performance.now()
    await assert.rejects(
      runTransaction(database, async (transaction) => {
        await transaction.query(persons).count()
        await transaction.create(persons, { last_name: "Zkušební" })
      })
    )
    assert.ok(performance.now() - start >= 250)
  })
})