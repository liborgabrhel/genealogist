import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"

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
import { startCleaning } from "./remove-expired-rows.server.ts"
import { rememberSentForm } from "./sent-forms.server.ts"
import { keptChanges, keptRows, persons, sentForms } from "./tables.ts"

const NAME = "Nezaměnitelný"

describe("what is kept for an hour", () => {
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

  /** Whether the text is anywhere in the files of the database. */
  const isInFiles = (text: string) =>
    readdirSync(folder).some((file) =>
      readFileSync(join(folder, file)).includes(text)
    )
  const isNameInFiles = () => isInFiles(NAME)

  const clean = async (database: Database) => {
    await (await startCleaning(database)).stop()
  }

  it("is gone from the files after an hour", async () => {
    const { close, database } = openDatabase(path)
    await migrateDatabase(database)
    await deleteSomebody(database, 59)
    await clean(database)
    assert.equal(await database.query(keptChanges).count(), 1)
    assert.ok(isNameInFiles())

    await database.updateMany(
      keptChanges,
      { created_at: "2026-12-24T12:00:00.000Z" },
      { where: gt("created_at", "") }
    )
    await clean(database)
    assert.equal(await database.query(keptChanges).count(), 0)
    assert.equal(await database.query(keptRows).count(), 0)
    assert.equal(isNameInFiles(), false)
    await close()
  })

  it("is gone once nobody reads the database, if somebody did at first", async (testContext) => {
    const timers = testContext.useFakeTimers()
    const { close, database } = openDatabase(path)
    await migrateDatabase(database)
    await deleteSomebody(database, 61)
    const reader = new DatabaseSync(path)
    reader.exec("BEGIN; SELECT * FROM kept_rows")

    const cleaning = await startCleaning(database)
    assert.equal(await database.query(keptChanges).count(), 0)
    assert.ok(isNameInFiles())

    reader.close()
    timers.advance(5 * 60 * 1000)
    await cleaning.stop()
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

  it("goes with the answers to the forms sent more than an hour ago", async () => {
    const { close, database } = openDatabase(path)
    await migrateDatabase(database)
    for (const [key, minutes] of [
      ["old", 61],
      ["new", 59],
    ] as const) {
      const answer: [string, string][] = [["Set-Cookie", `${NAME} ${key}`]]
      await rememberSentForm(database, key, "", answer)
      await database.update(sentForms, key, {
        created_at: new Date(Date.now() - minutes * 60 * 1000).toISOString(),
      })
    }

    await clean(database)
    const left = await database.query(sentForms).select("id").all()
    assert.deepEqual(left, [{ id: "new" }])
    assert.equal(isInFiles(`${NAME} old`), false)
    assert.ok(isInFiles(`${NAME} new`))
    await close()
  })
})