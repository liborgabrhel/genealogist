import * as assert from "remix/assert"
import { parseSafe } from "remix/data-schema"
import { describe, it } from "remix/test"

import { dateSpan, singleDate } from "./form-date.ts"

/** What the form says is wrong with the text, with ordinary spaces. */
function refuse(text: unknown, schema = dateSpan): string[] {
  const result = parseSafe(schema, text)
  if (result.success) return []
  return result.issues.map(({ message }) => message.replaceAll("\u00A0", " "))
}

describe("the date of a form", () => {
  it("is read, and unknown when nothing was filled in", () => {
    const unknown = { start: { precision: "unknown" }, end: null }
    for (const text of ["", undefined]) {
      const result = parseSafe(dateSpan, text)
      assert.deepEqual(result.success && result.value, unknown)
    }
    for (const text of ["29. 2. 1924", "9. 1940", "okolo 1868", "1940–?"]) {
      assert.deepEqual(refuse(text), [], text)
    }
  })

  it("says which date the calendar does not have", () => {
    const day = (date: string) =>
      `Den ${date} neexistuje. Oprav ho, nebo napiš jen měsíc a rok.`
    const month = (date: string) =>
      `Měsíc ${date} neexistuje. Oprav ho, nebo napiš jen rok.`

    assert.deepEqual(refuse("31.2.1923"), [day("31. 2. 1923")])
    assert.deepEqual(refuse("45. 5. 1923"), [day("45. 5. 1923")])
    assert.deepEqual(refuse("13. 1940"), [month("13. 1940")])
    assert.deepEqual(refuse("1. 13. 1940"), [month("13. 1940")])
    assert.deepEqual(refuse("1940 – 31. 4. 1948"), [day("31. 4. 1948")])
  })

  it("shows the shapes it takes when it cannot read the text", () => {
    for (const text of ["po válce", "1923-05-12", "1940–"]) {
      assert.deepEqual(refuse(text), [
        "Tohle datum nejde přečíst. Zkus třeba 12. 5. 1923, 9. 1940, 1931 nebo 1940–1948.",
      ])
    }
  })

  it("refuses an end before the start", () => {
    const [error = ""] = refuse("1948–1940")
    assert.match(error, /^Konec je před začátkem\./)
    assert.deepEqual(refuse("12. 5. 1940 – 1940"), [])
  })

  it("takes no span where one date is wanted", () => {
    const span =
      "Rozmezí se tu nedá uložit. Napiš jedno datum, nebo pole nech prázdné."

    assert.deepEqual(refuse("okolo 1940", singleDate), [])
    assert.deepEqual(refuse("1940–1948", singleDate), [span])
    assert.deepEqual(refuse("31. 2. 1940 – 1948", singleDate), [span])
    assert.deepEqual(refuse("po válce", singleDate), [
      "Tohle datum nejde přečíst. Zkus třeba 12. 5. 1923, 9. 1940 nebo 1931.",
    ])
  })
})