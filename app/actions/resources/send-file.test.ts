import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { sendFile } from "./send-file.ts"

const CONTENT = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255])

function send(contentType: string, name = "file") {
  return sendFile(
    { content: CONTENT, contentType, name },
    new Request("http://localhost/resources/documents/file")
  )
}

describe("sending a stored file", () => {
  it("opens a photo in place, byte for byte", async () => {
    const response = await send("image/png")

    assert.equal(response.status, 200)
    assert.equal(response.headers.get("Content-Type"), "image/png")
    assert.match(response.headers.get("Content-Disposition") ?? "", /^inline;/)
    assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff")
    assert.deepEqual(
      [...new Uint8Array(await response.arrayBuffer())],
      [...CONTENT]
    )
  })

  for (const type of ["image/svg+xml", "IMAGE/SVG+XML", "text/html", ""]) {
    it(`downloads ${type || "a file without a type"} and runs nothing from it`, async () => {
      const { headers } = await send(type)

      assert.match(headers.get("Content-Disposition") ?? "", /^attachment;/)
      assert.match(headers.get("Content-Security-Policy") ?? "", /sandbox/)
      assert.equal(headers.get("X-Content-Type-Options"), "nosniff")
    })
  }

  it("keeps a name with accents and quotes in the header", async () => {
    const { headers } = await send("application/pdf", `křestní "list".pdf`)

    assert.equal(
      headers.get("Content-Disposition"),
      "inline; filename*=UTF-8''k%C5%99estn%C3%AD%20%22list%22.pdf"
    )
  })

  it("answers 404 for a file that is not there", async () => {
    const response = await sendFile(null, new Request("http://localhost/"))

    assert.equal(response.status, 404)
  })
})