import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  changePrecision,
  type DatePrecision,
  type DateSpan,
  type PartialDate,
  readDateSpan,
  readPartialDate,
  writeDateSpan,
  writePartialDate,
} from "./date-text.ts"

const DAY: PartialDate = { precision: "day", year: 1923, month: 5, day: 12 }
const MONTH: PartialDate = { precision: "month", year: 1940, month: 9 }
const YEAR: PartialDate = { precision: "year", year: 1931 }
const AROUND: PartialDate = { precision: "around", year: 1868 }
const ESTIMATE: PartialDate = { precision: "unknown", year: 1938 }
const UNKNOWN: PartialDate = { precision: "unknown" }

const WRITTEN: [string, PartialDate][] = [
  ["12. 5. 1923", DAY],
  ["9. 1940", MONTH],
  ["1931", YEAR],
  ["okolo 1868", AROUND],
  ["1938?", ESTIMATE],
  ["datum neznámé", UNKNOWN],
]

describe("one date", () => {
  it("is written as 15b does and read back", () => {
    for (const [text, date] of WRITTEN) {
      assert.equal(writePartialDate(date), text)
      assert.deepEqual(readPartialDate(text), date)
    }
  })

  it("is read however it is typed", () => {
    const typed: [string, PartialDate][] = [
      [" 12.5.1923 ", DAY],
      ["12/05/1923", DAY],
      ["12.\u00A05.\u00A01923", DAY],
      ["09/1940", MONTH],
      ["Okolo roku 1868", AROUND],
      ["asi 1868", AROUND],
      ["cca 1868", AROUND],
      ["1938 ?", ESTIMATE],
      ["", UNKNOWN],
      ["  ", UNKNOWN],
      ["?", UNKNOWN],
      ["Neznámé", UNKNOWN],
    ]
    for (const [text, date] of typed) {
      assert.deepEqual(readPartialDate(text), date, text)
    }
  })

  it("is not guessed from a text that says none", () => {
    for (const text of [
      "13. 1940",
      "0. 1940",
      "32. 1. 1923",
      "12. 5.",
      "12. 5. 23",
      "193",
      "0193",
      "19311",
      "okolo",
      "okolo 9. 1940",
      "12. 5. 1923?",
      "květen 1923",
    ]) {
      assert.equal(readPartialDate(text), undefined, text)
    }
  })
})

describe("a span of dates", () => {
  it("is written and read back for every pair of precisions", () => {
    const dates = WRITTEN.map(([, date]) => date)
    for (const start of dates) {
      assert.deepEqual(readDateSpan(writeDateSpan({ start, end: null })), {
        start,
        end: null,
      })
      for (const end of dates) {
        if (start === UNKNOWN && end === UNKNOWN) continue
        const span: DateSpan = { start, end }
        assert.deepEqual(readDateSpan(writeDateSpan(span)), span)
      }
    }
  })

  it("has spaces around the dash only where a date has one inside", () => {
    for (const text of [
      "1940–1948",
      "1940–?",
      "?–1948",
      "1938?–1940",
      "9. 1940 – 6. 1948",
      "okolo 1940 – 1948",
    ]) {
      assert.equal(writeDateSpan(readDateSpan(text)!), text)
    }
    assert.equal(writeDateSpan(readDateSpan("1940 - 1948")!), "1940–1948")
  })

  it("is not guessed from a text that is something else", () => {
    for (const text of ["1923-05-12", "1940-48", "1940–", "–1948", "?–?"]) {
      assert.equal(readDateSpan(text), undefined, text)
    }
  })
})

describe("another precision", () => {
  const change = (date: PartialDate, precision: DatePrecision) => {
    const changed = changePrecision(date, precision)
    return changed && writePartialDate(changed)
  }

  it("keeps only what it says", () => {
    assert.equal(change(DAY, "day"), "12. 5. 1923")
    assert.equal(change(DAY, "month"), "5. 1923")
    assert.equal(change(DAY, "year"), "1923")
    assert.equal(change(YEAR, "around"), "okolo 1931")
    assert.equal(change(AROUND, "unknown"), "1868?")
    assert.equal(change(ESTIMATE, "year"), "1938")
  })

  it("invents nothing that is not known", () => {
    assert.equal(change(MONTH, "day"), undefined)
    assert.equal(change(YEAR, "month"), undefined)
    assert.equal(change(UNKNOWN, "year"), undefined)
  })
})