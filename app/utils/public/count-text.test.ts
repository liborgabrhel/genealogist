import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { writeCount } from "./count-text.ts"

describe("a count with its noun", () => {
  it("takes the form the number asks for", () => {
    const write = (count: number) =>
      writeCount(count, ["osoba", "osoby", "osob"])

    assert.equal(write(0), "0 osob")
    assert.equal(write(1), "1 osoba")
    assert.equal(write(4), "4 osoby")
    assert.equal(write(5), "5 osob")
    assert.equal(write(22), "22 osob")
    assert.equal(write(1234), "1\u00A0234 osob")
  })
})