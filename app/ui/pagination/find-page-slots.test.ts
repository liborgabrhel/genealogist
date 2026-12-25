import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findPageSlots } from "./find-page-slots.ts"

/** The slots of a wide place, and of a narrow one. */
function write(page: number, pageCount: number): [string, string] {
  const slots = findPageSlots(page, pageCount)
  const join = (isShown: (slot: (typeof slots)[number]) => boolean) =>
    slots
      .filter(isShown)
      .map((slot) => (slot.kind === "gap" ? "…" : slot.page))
      .join(" ")
  return [
    join((slot) => slot.kind === "page" || !slot.isNarrow),
    join((slot) => slot.kind === "gap" || !slot.isSpare),
  ]
}

describe("the pages a list offers", () => {
  it("are all of them up to seven", () => {
    assert.deepEqual(write(1, 2), ["1 2", "1 2"])
    assert.deepEqual(write(2, 3), ["1 2 3", "1 2 3"])
    assert.deepEqual(write(1, 5), ["1 2 3 4 5", "1 … 5"])
    assert.deepEqual(write(4, 7), ["1 2 3 4 5 6 7", "1 … 4 … 7"])
  })

  it("take seven slots whatever page is open", () => {
    assert.deepEqual(write(1, 25), ["1 2 3 4 5 … 25", "1 … 25"])
    assert.deepEqual(write(4, 25), ["1 2 3 4 5 … 25", "1 … 4 … 25"])
    assert.deepEqual(write(5, 25), ["1 … 4 5 6 … 25", "1 … 5 … 25"])
    assert.deepEqual(write(13, 25), ["1 … 12 13 14 … 25", "1 … 13 … 25"])
    assert.deepEqual(write(22, 25), ["1 … 21 22 23 24 25", "1 … 22 … 25"])
    assert.deepEqual(write(25, 25), ["1 … 21 22 23 24 25", "1 … 25"])
  })
})