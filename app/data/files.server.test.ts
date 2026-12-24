import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { migrateDatabase, openDatabase } from "./database.server.ts"
import { findPhotoFile } from "./files.server.ts"
import { createPhoto, listPhotos } from "./photos.server.ts"

describe("a stored photo", () => {
  it("reads back as the bytes it was saved from", async () => {
    const { close, database } = openDatabase(":memory:")
    await migrateDatabase(database)
    const content = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255])

    await createPhoto(database, {
      name: "Svatba",
      description: null,
      file: new File([content], "svatba.png", { type: "image/png" }),
      note: null,
      type: null,
      personsToConnect: [],
    })
    const [photo] = await listPhotos(database)
    const file = await findPhotoFile(database, photo?.id ?? "")

    assert.equal(file?.contentType, "image/png")
    assert.deepEqual([...(file?.content ?? [])], [...content])
    assert.equal(await findPhotoFile(database, "missing"), null)
    await close()
  })
})