import { DatabaseSync } from "node:sqlite"

import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openDatabase, readDatabaseName } from "./database.server.ts"
import { readDatabaseError } from "./database-error.server.ts"
import { persons } from "./tables.ts"

describe("the error of a database", () => {
  it("is found under the error of a query", async () => {
    const { close, database } = openDatabase(":memory:")
    const error = await database
      .query(persons)
      .count()
      .then(
        () => undefined,
        (reason: unknown) => reason
      )
    await close()

    assert.deepEqual(readDatabaseError(error), {
      code: "SQLITE_ERROR: no such table: persons",
      kind: "other",
    })
  })

  it("says that another connection holds the file", () => {
    const path = "file:database-error-test?mode=memory&cache=shared"
    const holder = new DatabaseSync(path)
    const other = new DatabaseSync(path)
    holder.exec("BEGIN IMMEDIATE")
    let error: unknown
    try {
      other.exec("BEGIN IMMEDIATE")
    } catch (reason) {
      error = reason
    }
    other.close()
    holder.close()

    assert.equal(readDatabaseError(error)?.kind, "busy")
  })

  it("is told by the primary part of an extended code", () => {
    const read = (errcode: number) =>
      readDatabaseError(Object.assign(new Error("words"), { errcode }))

    // SQLITE_IOERR_READ, SQLITE_CANTOPEN, SQLITE_NOTADB and a code that does not exist.
    assert.deepEqual(read(266), { code: "SQLITE_IOERR: words", kind: "lost" })
    assert.equal(read(14)?.kind, "lost")
    assert.equal(read(26)?.kind, "unusable")
    assert.deepEqual(read(99), { code: "SQLITE_99: words", kind: "other" })
  })

  it("is not read out of another error", () => {
    assert.equal(readDatabaseError(new Error("words")), undefined)
    assert.equal(readDatabaseError("words"), undefined)
  })
})

describe("the name of a database", () => {
  it("is the file without its folder and options", () => {
    assert.equal(
      readDatabaseName("./db/genealogist.sqlite"),
      "genealogist.sqlite"
    )
    assert.equal(readDatabaseName("file:a.sqlite?mode=memory"), "a.sqlite")
  })
})