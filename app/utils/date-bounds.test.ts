import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findAgeRange, findBounds, isSurelyBefore } from "./date-bounds.ts"
import { readDateSpan } from "./public/date-text.ts"

const bound = (text: string) => findBounds(readDateSpan(text)!)

describe("the days a date can mean", () => {
  it("are as many as the date leaves open", () => {
    for (const [text, first, last] of [
      ["14. 3. 1934", "1934-03-14", "1934-03-14"],
      ["2. 1924", "1924-02-01", "1924-02-29"],
      ["1902", "1902-01-01", "1902-12-31"],
      ["9. 1940 – 1948", "1940-09-01", "1948-12-31"],
      ["1940–1940", "1940-01-01", "1940-12-31"],
    ] as const) {
      const bounds = bound(text)
      assert.equal(bounds?.first.toString(), first, text)
      assert.equal(bounds?.last.toString(), last, text)
    }
  })

  it("are nobody's to say of an estimate, on either side", () => {
    for (const text of [
      "okolo 1868",
      "1938?",
      "neznámé",
      "1940–?",
      "?–1948",
      "okolo 1940 – 1948",
      "1948–1940",
    ]) {
      assert.equal(bound(text), undefined, text)
    }
  })
})

describe("two dates that are not whole", () => {
  it("come one after the other only when they cannot meet", () => {
    const isBefore = (first: string, second: string) =>
      isSurelyBefore(bound(first)!, bound(second)!)

    assert.equal(isBefore("1901", "1902"), true)
    assert.equal(isBefore("1. 1. 1902", "2. 1. 1902"), true)
    assert.equal(isBefore("1902", "1902"), false)
    assert.equal(isBefore("1. 1902", "1902"), false)
    assert.equal(isBefore("1902", "1901"), false)
  })

  it("give the lowest and the highest age", () => {
    const range = (birth: string, date: string) =>
      Object.values(findAgeRange(bound(birth)!, bound(date)!))

    assert.deepEqual(range("14. 3. 1934", "13. 3. 1950"), [15, 15])
    assert.deepEqual(range("14. 3. 1934", "14. 3. 1950"), [16, 16])
    assert.deepEqual(range("1934", "1950"), [15, 16])
    assert.deepEqual(range("1934", "14. 3. 1950"), [15, 16])
    assert.deepEqual(range("1934", "1934"), [0, 0])
  })
})