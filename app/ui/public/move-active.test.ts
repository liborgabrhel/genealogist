import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { moveActive } from "./move-active.ts"

describe("moving in a menu", () => {
  it("goes round from the last option to the first", () => {
    assert.equal(moveActive(undefined, 1, 3), 0)
    assert.equal(moveActive(undefined, -1, 3), 2)
    assert.equal(moveActive(2, 1, 3), 0)
    assert.equal(moveActive(0, -1, 3), 2)
    assert.equal(moveActive(undefined, 1, 0), undefined)
  })
})