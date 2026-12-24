import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

const CONTENT = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255])

function photoForm(type: string) {
  const form = new FormData()
  form.set("name", "Svatba")
  form.set("typeToCreate.name", "rodinná")
  form.set("file", new File([CONTENT], "svatba.png", { type }))
  return form
}

describe("adding a photo", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  beforeEach(async () => {
    app = await startTestApp()
  })

  afterEach(() => app.close())

  it("saves the photo with its new type and lists it", async () => {
    const response = await app.post("/photos/add-photo", photoForm("image/png"))

    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), "/photos")
    assert.match(await (await app.get("/photos")).text(), /Svatba/)
    assert.match(await (await app.get("/photos/add-photo")).text(), /rodinná/)
  })

  it("refuses a file that is no image", async () => {
    const response = await app.post(
      "/photos/add-photo",
      photoForm("text/plain")
    )

    assert.equal(response.status, 400)
    assert.match(await response.text(), /File must be an image/)
  })

  it("refuses a form without a file and a type that already exists", async () => {
    await app.post("/photos/add-photo", photoForm("image/png"))
    const taken = await app.post("/photos/add-photo", photoForm("image/png"))
    const form = photoForm("image/png")
    form.delete("file")
    const missing = await app.post("/photos/add-photo", form)

    assert.equal(taken.status, 400)
    assert.match(await taken.text(), /This type already exists/)
    assert.equal(missing.status, 400)
    assert.match(await missing.text(), /id="add-photo-file-errors"><div>Req/)
  })
})