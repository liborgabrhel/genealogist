import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readFormFingerprint } from "./form-fingerprint.ts"

const ADDRESS = "http://localhost/persons/add-person?sort=birth"

function read(fields: [string, string | File][], address = ADDRESS) {
  const formData = new FormData()
  for (const [name, value] of fields) formData.append(name, value)
  return readFormFingerprint(new URL(address), formData)
}

const picture = (content: string, name = "a.png", type = "image/png") =>
  new File([content], name, { type })

describe("the fingerprint of a form", () => {
  it("is the same for the same form", async () => {
    const fields = (): [string, string | File][] => [
      ["name", "Svatba"],
      ["file", picture("obraz")],
    ]
    assert.equal(await read(fields()), await read(fields()))
  })

  it("differs by everything that is in it", async () => {
    const forms = await Promise.all([
      read([["name", "Svatba"]]),
      read([["name", "Svatba"]], "http://localhost/persons/add-person"),
      read([["note", "Svatba"]]),
      read([["name", "Svatby"]]),
      read([
        ["name", "Svatba"],
        ["name", ""],
      ]),
      read([
        ["name", "a"],
        ["note", "b"],
      ]),
      read([
        ["note", "b"],
        ["name", "a"],
      ]),
      read([["file", picture("obraz")]]),
      read([["file", picture("obraX")]]),
      read([["file", picture("obraz", "b.png")]]),
      read([["file", picture("obraz", "a.png", "image/gif")]]),
    ])
    assert.equal(new Set(forms).size, forms.length)
  })
})