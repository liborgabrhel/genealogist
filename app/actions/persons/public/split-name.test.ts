import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { splitName } from "./split-name.ts"

describe("a name somebody searched for", () => {
  it("ends with the last name, and is only that when it has one word", () => {
    assert.deepEqual(splitName(" marie  magdalena nov "), {
      firstName: "marie magdalena",
      lastName: "nov",
    })
    assert.deepEqual(splitName("Kovář"), { firstName: "", lastName: "Kovář" })
    assert.deepEqual(splitName(" "), { firstName: "", lastName: "" })
  })
})