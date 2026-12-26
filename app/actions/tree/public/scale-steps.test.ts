import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findNextScale, isWhole, writeScale } from "./scale-steps.ts"

describe("findNextScale", () => {
  it("goes through the steps and ends", () => {
    assert.equal(findNextScale(1, "larger"), 1.25)
    assert.equal(findNextScale(1, "smaller"), 0.8)
    assert.equal(findNextScale(2, "larger"), undefined)
    assert.equal(findNextScale(0.25, "smaller"), undefined)
  })

  it("goes from between two steps to the nearer in its direction", () => {
    assert.equal(findNextScale(0.83, "larger"), 1)
    assert.equal(findNextScale(0.83, "smaller"), 0.8)
  })

  it("skips a step that reads the same", () => {
    assert.equal(findNextScale(0.998, "larger"), 1.25)
    assert.equal(findNextScale(1.002, "smaller"), 0.8)
  })
})

describe("writeScale", () => {
  it("writes whole percent", () => {
    assert.equal(writeScale(0.8312), "83\u00a0%")
    assert.ok(isWhole(0.998))
    assert.ok(!isWhole(0.99))
  })
})