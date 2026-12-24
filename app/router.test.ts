import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "./test-app.server.ts"

describe("a form the app refuses before an action reads it", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  before(async () => {
    app = await startTestApp()
  })

  after(() => app.close())

  it("is one sent from another site", async () => {
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({ firstName: "Marie", lastName: "Nováková" }),
      { Origin: "http://elsewhere.test" }
    )

    assert.equal(response.status, 403)
    assert.match(await (await app.get("/persons")).text(), /No persons found/)
  })

  it("is one with too many fields", async () => {
    const fields = Array.from({ length: 1001 }, () => ["note", ""])
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams(fields)
    )

    assert.equal(response.status, 413)
    assert.match(await response.text(), /The form was not saved/)
  })

  it("is one with two files", async () => {
    const form = new FormData()
    form.append("file", new File(["a"], "a.png", { type: "image/png" }))
    form.append("file", new File(["b"], "b.png", { type: "image/png" }))
    const response = await app.post("/photos/add-photo", form)

    assert.equal(response.status, 400)
    assert.match(await response.text(), /The form could not be read/)
  })

  it("is one that is cut off", async () => {
    const response = await app.post("/photos/add-photo", "--b\r\nnonsense", {
      "Content-Type": "multipart/form-data; boundary=b",
    })

    assert.equal(response.status, 400)
    assert.match(await response.text(), /The form could not be read/)
  })
})