import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDateSpan } from "./public/date-text.ts"
import { describeYearRange, findYearRange } from "./year-range.ts"

const write = (...dates: string[]) => {
  const range = findYearRange(dates.map((date) => readDateSpan(date)!))
  return range && describeYearRange(range).text.replaceAll("\u00A0", " ")
}

describe("the years of several dates", () => {
  it("go from the first to the last, whatever is known of the day", () => {
    assert.equal(write("12. 5. 1923", "1849", "9. 1940"), "1849–1940")
  })

  it("count both sides of a span", () => {
    assert.equal(write("1940–1948", "1945"), "1940–1948")
    assert.equal(write("?–1948"), "1948")
  })

  it("are one year when nothing else happened", () => {
    assert.equal(write("1923", "4. 1923"), "1923")
  })

  it("say what is not certain about the first and the last", () => {
    assert.equal(write("1849?", "2024"), "1849? – 2024")
    assert.equal(write("okolo 1849", "2024"), "okolo 1849 – 2024")
    assert.equal(write("1923?"), "1923?")
  })

  it("are certain once one of the dates is", () => {
    assert.equal(write("1849?", "okolo 1849", "3. 2. 1849"), "1849")
    assert.equal(write("1849?", "okolo 1849", "1900"), "okolo 1849 – 1900")
  })

  it("are none where no date has a year", () => {
    assert.equal(write("neznámé"), null)
    assert.equal(write(), null)
  })
})