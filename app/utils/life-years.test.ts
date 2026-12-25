import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type LifeEvent } from "../data/person-lives.server.ts"
import { writeLifeYears } from "./life-years.ts"
import { readDateSpan } from "./public/date-text.ts"

/** Dates as a form takes them; `null` is an event that is not recorded. */
function write(birth: string | null, death: string | null, isLiving = false) {
  const toEvent = (text: string | null): LifeEvent | null =>
    text === null ? null : { date: readDateSpan(text)!, place: null }
  const { isIncomplete, spoken, text } = writeLifeYears({
    birth: toEvent(birth),
    death: toEvent(death),
    state: isLiving
      ? { kind: "living" }
      : { kind: "deceased", age: null, isUndated: false },
  })
  assert.equal(isIncomplete, text.includes("?"))
  return [text.replaceAll("\u00A0", " "), spoken]
}

describe("the years of a life", () => {
  it("are those of the birth and the death", () => {
    assert.deepEqual(write("14. 3. 1934", "11. 2019"), [
      "1934–2019",
      "narození 1934, úmrtí 2019",
    ])
    assert.deepEqual(write("27. 4. 1959", null, true), [
      "1959–",
      "narození 1959",
    ])
  })

  it("say what is only approximate or estimated", () => {
    assert.deepEqual(write("okolo 1868", "1931"), [
      "okolo 1868 – 1931",
      "narození okolo 1868, úmrtí 1931",
    ])
    assert.deepEqual(write("1938?", "1990"), [
      "1938?–1990",
      "rok narození neznámý, odhad pro řazení 1938, úmrtí 1990",
    ])
  })

  it("have a word between the sides of a span, unless it is one year", () => {
    assert.deepEqual(write("1838–1842", "1901"), [
      "1838 až 1842 – 1901",
      "narození 1838 až 1842, úmrtí 1901",
    ])
    assert.deepEqual(write("okolo 1875", "1940–?"), [
      "okolo 1875 – 1940 až ?",
      "narození okolo 1875, úmrtí 1940 až neznámý rok",
    ])
    assert.equal(write("3. 1901 – 5. 1901", "1950")[0], "1901–1950")
  })

  it("have a question mark for what the archive does not have", () => {
    assert.deepEqual(write("1. 12. 1939", "neznámé"), [
      "1939–?",
      "narození 1939, rok úmrtí neznámý",
    ])
    assert.deepEqual(write("1939", null), write("1939", "neznámé"))
    assert.deepEqual(write(null, "1901"), [
      "?–1901",
      "rok narození neznámý, úmrtí 1901",
    ])
    assert.equal(write(null, null)[0], "?–?")
    assert.equal(write(null, null, true)[0], "?–")
  })

  it("break only after the dash and between the sides of a span", () => {
    const { text } = writeLifeYears({
      birth: { date: readDateSpan("okolo 1868")!, place: null },
      death: { date: readDateSpan("okolo 1931")!, place: null },
      state: { kind: "deceased", age: null, isUndated: false },
    })
    assert.equal(text, "okolo\u00A01868\u00A0– okolo\u00A01931")

    const { text: spanned } = writeLifeYears({
      birth: { date: readDateSpan("okolo 1838 – okolo 1842")!, place: null },
      death: { date: readDateSpan("1901")!, place: null },
      state: { kind: "deceased", age: null, isUndated: false },
    })
    assert.equal(spanned, "okolo\u00A01838\u00A0až okolo\u00A01842\u00A0– 1901")
  })
})