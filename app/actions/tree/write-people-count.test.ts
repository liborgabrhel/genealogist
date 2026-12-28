import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { writePeopleCount } from "./write-people-count.ts"

describe("the number of persons in a tree", () => {
  it("is written as it is read", () => {
    assert.equal(writePeopleCount(1, 1), "1 z 1 osoby")
    assert.equal(writePeopleCount(1, 2), "1 ze 2 osob")
    assert.equal(writePeopleCount(2, 4), "2 ze 4 osob")
    assert.equal(writePeopleCount(5, 5), "5 z 5 osob")
    assert.equal(writePeopleCount(18, 248), "18 z 248 osob")
  })
})