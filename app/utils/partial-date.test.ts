import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  compareDateSpans,
  isDateUnknown,
  isDeathBeforeBirth,
  isInCalendar,
  isReversed,
  writeAge,
  writeAgeInLife,
} from "./partial-date.ts"
import { readDateSpan, writeDateSpan } from "./public/date-text.ts"

const read = (text: string) => readDateSpan(text)!

describe("dates that are not whole", () => {
  it("are in the calendar unless their day never was", () => {
    assert.equal(isInCalendar(read("29. 2. 1924").start), true)
    assert.equal(isInCalendar(read("29. 2. 1923").start), false)
    assert.equal(isInCalendar(read("31. 4. 1923").start), false)
    assert.equal(isInCalendar(read("2. 1923").start), true)
  })

  it("are unknown only when no side of them is known", () => {
    for (const text of ["neznámé", "1938?", "1938?–1940?", "1938?–?"]) {
      assert.equal(isDateUnknown(read(text)), true, text)
    }
    for (const text of ["1931", "okolo 1931", "1940–?", "?–1940", "9. 1940"]) {
      assert.equal(isDateUnknown(read(text)), false, text)
    }
  })

  it("have a death before a birth only when all of it is", () => {
    const check = (birth: string, death: string) =>
      isDeathBeforeBirth(read(birth), read(death))

    assert.equal(check("14. 3. 1934", "13. 3. 1934"), true)
    assert.equal(check("1950", "1940–1948"), true)
    // They may have died in the last of those years.
    assert.equal(check("1945", "1940–1948"), false)
    assert.equal(check("1950", "1940–?"), false)
    assert.equal(check("1950", "okolo 1940"), false)
    assert.equal(check("neznámé", "1940"), false)
  })

  it("end before they start only when that is certain", () => {
    for (const text of [
      "1948–1940",
      "9. 1940 – 8. 1940",
      "2. 1. 1940 – 1. 1. 1940",
    ]) {
      assert.equal(isReversed(read(text)), true, text)
    }
    for (const text of [
      "1940",
      "1940–1940",
      "9. 1940 – 1940",
      "okolo 1948 – 1940",
      "1940–1938?",
      "1940–?",
    ]) {
      assert.equal(isReversed(read(text)), false, text)
    }
  })

  it("sort as 15b says", () => {
    const sorted = [
      "okolo 1868",
      "12. 5. 1923",
      "31. 8. 1940",
      "9. 1940",
      "1. 9. 1940",
      "12. 1940",
      "1940",
      "okolo 1940",
      "1940?",
      "?–1948",
      "1953",
      "datum neznámé",
    ]
    const dates = sorted.toReversed().map(read).toSorted(compareDateSpans)
    assert.deepEqual(dates.map(writeDateSpan), sorted)
  })
})

describe("an age", () => {
  const BIRTH = "14. 3. 1934"
  const age = (birth: string, date: string) =>
    writeAge(read(birth).start, read(date))

  it("is what 13a shows", () => {
    assert.equal(age(BIRTH, BIRTH), "0 let")
    assert.equal(age(BIRTH, "1940–1948"), "6–14 let")
    assert.equal(age(BIRTH, "1953"), "19 let")
    assert.equal(age(BIRTH, "2. 11. 2019"), "85 let")
  })

  it("waits for the birthday where it is known", () => {
    assert.equal(age(BIRTH, "13. 3. 1950"), "15 let")
    assert.equal(age(BIRTH, "14. 3. 1950"), "16 let")
    assert.equal(age(BIRTH, "2. 1950"), "15 let")
    assert.equal(age(BIRTH, "3. 1950"), "16 let")
  })

  it("has a tilde around an estimate", () => {
    assert.equal(age(BIRTH, "1957?"), "~23 let")
    assert.equal(age("okolo 1868", "1931"), "~63 let")
    assert.equal(age(BIRTH, "okolo 1940 – 1948"), "~6–14 let")
    assert.equal(age(BIRTH, "1940 – okolo 1948"), "6–~14 let")
    assert.equal(age(BIRTH, "1940 – okolo 1940"), "~6 let")
    assert.equal(age(BIRTH, "1940–1938?"), "~4–6 let")
  })

  it("is counted in the right words", () => {
    assert.equal(age("1930", "1931"), "1 rok")
    assert.equal(age("1930", "1934"), "4 roky")
    assert.equal(age("1930", "1935"), "5 let")
  })

  it("says which side of a span is known", () => {
    assert.equal(age(BIRTH, "1940–?"), "od 6 let")
    assert.equal(age(BIRTH, "?–1948"), "do 14 let")
    assert.equal(age(BIRTH, "okolo 1935 – ?"), "od ~1 roku")
  })

  it("is not there without a year or before the birth", () => {
    assert.equal(age(BIRTH, "neznámé"), undefined)
    assert.equal(age("neznámé", "1940"), undefined)
    assert.equal(age(BIRTH, "13. 3. 1934"), undefined)
    assert.equal(age(BIRTH, "1933"), undefined)
  })
})

describe("an age in a life", () => {
  const age = (birth: string, death: string | null, date: string) =>
    writeAgeInLife(
      { birth: read(birth), death: death === null ? null : read(death) },
      read(date)
    )

  it("ends with the death", () => {
    assert.equal(age("1934", "2. 11. 2019", "2. 11. 2019"), "85 let")
    assert.equal(age("1934", "2. 11. 2019", "8. 11. 2019"), undefined)
    assert.equal(age("1934", "1940–1948", "1947"), "13 let")
    assert.equal(age("1934", "1940–1948", "1949"), undefined)
    assert.equal(age("1868", "okolo 1931", "1940"), undefined)
  })

  it("is the one at the start of what lasted past the death", () => {
    assert.equal(age("1934", "1950", "1940–1960"), "od 6 let")
    assert.equal(age("1934", "1950", "?–1960"), undefined)
  })

  it("goes on without a death that has a date", () => {
    assert.equal(age("1934", null, "2024"), "90 let")
    assert.equal(age("1934", "neznámé", "2024"), "90 let")
  })

  it("needs a birth", () => {
    const life = { birth: null, death: read("1950") }
    assert.equal(writeAgeInLife(life, read("1940")), undefined)
  })
})