import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import * as assert from "remix/assert"
import { type Database, gt } from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../test-app.server.ts"
import {
  migrateDatabase,
  openDatabase,
  runTransaction,
} from "./database.server.ts"
import { newRow } from "./new-row.ts"
import { deletePerson } from "./person-deletion.server.ts"
import { removeExpiredChanges } from "./remove-expired-changes.server.ts"
import { keptChanges, keptRows, persons } from "./tables.ts"

const NAME = "Nezaměnitelný"

describe("what is kept of a deleted person", () => {
  let folder: string
  let path: string

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "genealogist-"))
    path = join(folder, "test.sqlite")
  })

  afterEach(() => rmSync(folder, { recursive: true }))

  /** Deletes a person as long ago as is asked. */
  async function deleteSomebody(database: Database, minutes: number) {
    const row = { ...newRow(), last_name: NAME, is_alive: false }
    await database.create(persons, row)
    const deletion = await runTransaction(database, (transaction) =>
      deletePerson(transaction, row.id)
    )
    await database.update(keptChanges, deletion!.changeId, {
      created_at: new Date(Date.now() - minutes * 60 * 1000).toISOString(),
    })
  }

  /** Whether the name is anywhere in the files of the database. */
  const isNameInFiles = () =>
    readdirSync(folder).some((file) =>
      readFileSync(join(folder, file)).includes(NAME)
    )

  it("is gone from the files after an hour", async () => {
    const { close, database } = openDatabase(path)
    await migrateDatabase(database)
    await deleteSomebody(database, 59)
    await removeExpiredChanges(database)
    assert.equal(await database.query(keptChanges).count(), 1)
    assert.ok(isNameInFiles())

    await database.updateMany(
      keptChanges,
      { created_at: "2026-12-24T12:00:00.000Z" },
      { where: gt("created_at", "") }
    )
    await removeExpiredChanges(database)
    assert.equal(await database.query(keptChanges).count(), 0)
    assert.equal(await database.query(keptRows).count(), 0)
    assert.equal(isNameInFiles(), false)
    await close()
  })

  it("goes when the app starts, if it was stopped meanwhile", async () => {
    const { close, database } = openDatabase(path)
    await migrateDatabase(database)
    await deleteSomebody(database, 24 * 60)
    await close()
    assert.ok(isNameInFiles())

    const app = await startTestApp(path)
    assert.equal(isNameInFiles(), false)
    await app.close()
  })
})