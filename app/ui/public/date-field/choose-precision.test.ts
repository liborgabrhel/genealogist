import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  DATE_PRECISIONS,
  type DatePrecision,
} from "../../../utils/public/date-text.ts"
import { choosePrecision, isPressed } from "./choose-precision.ts"

/** The new text, or the question with the selected part of the text between brackets. */
function choose(text: string, precision: DatePrecision, typed = text) {
  const choice = choosePrecision(typed, text, precision)
  if (choice === undefined || "text" in choice) return choice?.text
  const [from, to] = choice.selection
  const marked = `${text.slice(0, from)}[${text.slice(from, to)}]${text.slice(to)}`
  return [marked, choice.question?.replaceAll("\u00A0", " ")]
}

describe("the pressed precision", () => {
  it("is the one of the text", () => {
    const pressed = (text: string) =>
      DATE_PRECISIONS.flatMap((precision) => {
        const state = isPressed(text, precision)
        return state === "false" ? [] : [`${precision} ${state}`]
      })

    assert.deepEqual(pressed("12. 5. 1923"), ["day true"])
    assert.deepEqual(pressed("1938?"), ["unknown true"])
    assert.deepEqual(pressed("neznámé"), ["unknown true"])
    assert.deepEqual(pressed("1940–1948"), ["year true"])
    assert.deepEqual(pressed("9. 1940 – 1948"), ["month mixed", "year mixed"])
    assert.deepEqual(pressed("1940–?"), ["year true"])
    assert.deepEqual(pressed(""), [])
    assert.deepEqual(pressed("po válce"), [])
  })
})

describe("choosing a precision", () => {
  it("writes the date with only as much as it says", () => {
    assert.equal(choose("12. 5. 1923", "month"), "5. 1923")
    assert.equal(choose("1931", "around"), "okolo 1931")
    assert.equal(choose("1931", "unknown"), "1931?")
    assert.equal(choose("", "unknown"), "neznámé")
    assert.equal(choose("1931", "year"), undefined)
  })

  it("gives back what was typed", () => {
    assert.equal(choose("1923?", "day", "12. 5. 1923"), "12. 5. 1923")
    assert.equal(choose("1931?", "around", "1931"), "okolo 1931")
  })

  it("takes both sides of a span and leaves the one that says less", () => {
    assert.equal(choose("1940–1948", "around"), "okolo 1940 – okolo 1948")
    assert.equal(choose("12. 9. 1940 – 1948", "month"), "9. 1940 – 1948")
    assert.equal(choose("okolo 1940 – ?", "year"), "1940–?")
    assert.equal(
      choose("okolo 1940 – okolo 1948", "month", "9. 1940 – 1948"),
      "9. 1940 – okolo 1948"
    )
  })

  it("asks for what the text does not say, and where to write it", () => {
    assert.deepEqual(choose("1931", "day"), [
      "[]1931",
      "Chybí den a měsíc. Napiš je před rok, třeba 12. 5. 1931.",
    ])
    assert.deepEqual(choose("1931", "month"), [
      "[]1931",
      "Chybí měsíc. Napiš ho před rok, třeba 9. 1931.",
    ])
    assert.deepEqual(choose("9. 1940", "day"), [
      "[]9. 1940",
      "Chybí den. Napiš ho před měsíc, třeba 12. 9. 1940.",
    ])
    assert.deepEqual(choose("neznámé", "around"), [
      "[neznámé]",
      "Chybí rok. Napiš ho místo slova, třeba 1931.",
    ])
    assert.deepEqual(choose("okolo 1931", "day", "1931"), [
      "[okolo 1931]",
      "Chybí den a měsíc. Napiš je i s rokem, třeba 12. 5. 1931.",
    ])
    assert.deepEqual(choose("", "month"), [
      "[]",
      "Napiš měsíc a rok, třeba 9. 1940.",
    ])
  })

  it("says which side of a span does not say enough", () => {
    assert.deepEqual(choose("9. 1940 – 1948", "month"), [
      "9. 1940 – []1948",
      "U konce chybí měsíc. Napiš ho před rok, třeba 6. 1948.",
    ])
    assert.deepEqual(choose("1940–1948", "day"), [
      "[]1940–1948",
      "U začátku chybí den a měsíc. Napiš je před rok, třeba 12. 5. 1940.",
    ])
    assert.deepEqual(choose("?–1948", "month"), [
      "?–[]1948",
      "U konce chybí měsíc. Napiš ho před rok, třeba 6. 1948.",
    ])
  })

  it("never writes over a text it cannot read", () => {
    for (const precision of DATE_PRECISIONS) {
      assert.deepEqual(choose("po válce", precision), ["[po válce]", undefined])
    }
  })
})