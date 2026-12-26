import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { limitTreeScale, toTreeScaleCookie } from "./public/tree-scale.ts"
import { readTreeScale } from "./tree-scale.ts"

const readFrom = (cookie?: string) =>
  readTreeScale(
    new Request("http://localhost/", {
      headers: cookie === undefined ? {} : { Cookie: cookie },
    })
  )

describe("readTreeScale", () => {
  it("reads what the browser kept", () => {
    for (const scale of [0.25, 0.8312, 2]) {
      const [kept] = toTreeScaleCookie(scale).split(";")
      assert.equal(readFrom(`other=1; ${kept}`), scale)
    }
  })

  it("does not take what the tree cannot have", () => {
    for (const value of ["", "0", "0.2", "2.01", "-1", "NaN", "Infinity", "a"])
      assert.equal(readFrom(`genealogist-tree-scale=${value}`), 1)
    assert.equal(readFrom(), 1)
  })
})

describe("limitTreeScale", () => {
  it("stays between a quarter and a double", () => {
    assert.equal(limitTreeScale(0.1), 0.25)
    assert.equal(limitTreeScale(5), 2)
    assert.equal(limitTreeScale(0.831249), 0.8312)
  })
})