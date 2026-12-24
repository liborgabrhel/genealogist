import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "../test-app.server.ts"

describe("the pages", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  before(async () => {
    app = await startTestApp()
  })

  after(() => app.close())

  const pages = [
    ["/", "Persons"],
    ["/tree/any", "Family Tree"],
    ["/tree/any/detail/other", "Person Detail"],
    ["/persons", "No persons found"],
    ["/persons/add-person", "Add Person"],
    ["/persons/edit-person/any", "Edit Person"],
    ["/photos", "No photos found"],
    ["/photos/add-photo", "Add Photo"],
    ["/photos/edit-photo/any", "Edit Photo"],
  ] as const

  for (const [path, text] of pages) {
    it(`draws ${path}`, async () => {
      const response = await app.get(path)

      assert.equal(response.status, 200)
      assert.ok((await response.text()).includes(text))
    })
  }

  it("answers an unknown address with a 404 page", async () => {
    const response = await app.get("/nope")

    assert.equal(response.status, 404)
    assert.match(await response.text(), /could not be found/)
  })
})