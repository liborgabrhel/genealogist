import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { writeInitials } from "./initials.ts"

describe("the initials of a person", () => {
  it("are of both names, or of the one that is known", () => {
    assert.equal(writeInitials("Žofie", "Malá"), "ŽM")
    assert.equal(writeInitials(null, "Malý"), "M")
  })

  it("take Ch for one letter", () => {
    assert.equal(writeInitials("Cyril", "Chalupa"), "CCh")
  })
})