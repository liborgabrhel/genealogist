import { mkdtemp, rm } from "node:fs/promises"
import { DatabaseSync } from "node:sqlite"
import { tmpdir } from "node:os"
import { join } from "node:path"

import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

describe("the address of a document", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>
  let folder: string

  // No page adds a document yet, so the test writes one beside the app, into the same file.
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "genealogist-"))
    const path = join(folder, "test.sqlite")
    app = await startTestApp(path)
    const connection = new DatabaseSync(path)
    connection
      .prepare(
        "INSERT INTO documents (id, name, file_name, content_type, content, created_at, updated_at) VALUES ('a', 'Křestní list', 'krestni-list.pdf', 'application/pdf', x'25504446', '', '')"
      )
      .run()
    connection.close()
  })

  afterEach(async () => {
    await app.close()
    await rm(folder, { force: true, recursive: true })
  })

  it("keeps the extension of the name", async () => {
    const response = await app.get("/resources/documents/krestni-list.pdf")

    assert.equal(response.status, 200)
    assert.equal(await response.text(), "%PDF")
  })

  it("answers 404 for a name nobody has", async () => {
    const response = await app.get("/resources/documents/jiny.pdf")

    assert.equal(response.status, 404)
  })
})