import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDateSpan } from "./public/date-text.ts"
import { describeYearRange, findYearRange, reachesInto } from "./year-range.ts"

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

describe("a range of years", () => {
  const reach = (
    date: string,
    fromYear: number | null,
    toYear: number | null
  ) => reachesInto(readDateSpan(date)!, fromYear, toYear)

  it("takes what happened in one of its years, the first and the last too", () => {
    for (const date of [
      "1. 1. 1931",
      "12. 1940",
      "1935",
      "okolo 1931",
      "1940?",
    ]) {
      assert.ok(reach(date, 1931, 1940), date)
    }
    for (const date of ["31. 12. 1930", "1. 1941", "1930?", "okolo 1941"]) {
      assert.ok(!reach(date, 1931, 1940), date)
    }
  })

  it("takes what lasted into it, also from before it until after it", () => {
    for (const date of ["1920–1931", "1940–1950", "1920–1950"]) {
      assert.ok(reach(date, 1931, 1940), date)
    }
    assert.ok(!reach("1920–1930", 1931, 1940))
  })

  it("goes by the one year that is known of a span", () => {
    assert.ok(reach("1940–?", 1931, 1940))
    assert.ok(reach("?–1931", 1931, 1940))
    assert.ok(!reach("1920–?", 1931, 1940))
  })

  it("is open on the side that is missing", () => {
    assert.ok(reach("2024", 1945, null))
    assert.ok(!reach("1944", 1945, null))
    assert.ok(reach("1849", null, 1900))
    assert.ok(!reach("1901", null, 1900))
  })

  it("has nothing without a year, even when it is open on both", () => {
    assert.ok(!reach("neznámé", 1931, 1940))
    assert.ok(!reach("neznámé", null, null))
  })
})