import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findCurrent } from "./find-current.ts"

describe("the current section", () => {
  it("is the one whose page is open", () => {
    assert.equal(findCurrent("/", "/"), "page")
    assert.equal(findCurrent("/persons", "/persons"), "page")
  })

  it("is the one the page lies in", () => {
    assert.equal(findCurrent("/persons", "/persons/add-person"), "true")
  })

  it("is no other", () => {
    assert.equal(findCurrent("/", "/persons"), undefined)
    assert.equal(findCurrent("/persons", "/persons-old"), undefined)
    assert.equal(findCurrent("/photos", "/persons"), undefined)
  })
})