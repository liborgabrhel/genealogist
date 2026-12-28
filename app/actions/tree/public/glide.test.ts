import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDuration } from "./glide.ts"

describe("the length of a motion", () => {
  it("is the same however the style writes it", () => {
    assert.equal(readDuration("300ms"), 300)
    assert.equal(readDuration(".3s"), 300)
    assert.equal(readDuration("0.15s"), 150)
  })
})