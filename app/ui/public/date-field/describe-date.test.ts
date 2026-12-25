import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { describeDate } from "./describe-date.ts"

/** The lines with ordinary spaces, and a mark at a warning. */
function read(text: string, isLeft = false): string {
  const { isWarning, lines } = describeDate(text, isLeft)
  const sentence = lines.join(" | ").replaceAll("\u00A0", " ")
  return isWarning ? `! ${sentence}` : sentence
}

describe("the sentence under a date", () => {
  it("says how the text was read", () => {
    const sentences = {
      "": "Datum není povinné. Prázdné pole se uloží jako neznámé.",
      "12. 5. 1923": "Celé datum: 12. května 1923.",
      "9. 1940": "Měsíc a rok: září 1940. Den zůstane nevyplněný.",
      "1931": "Jen rok 1931. Archiv si 1. leden nevymyslí.",
      "okolo 1868": "Okolo roku 1868. Rok je jen přibližný.",
      "1938?": "! Neznámé datum. Rok 1938 je jen odhad kvůli řazení.",
      neznámé: "! Neznámé datum. Bez odhadu se zařadí až na konec.",
    }
    for (const [text, sentence] of Object.entries(sentences)) {
      assert.equal(read(text), sentence)
    }
  })

  it("has a line for each side of a span", () => {
    assert.equal(read("9. 1940 – 1948"), "Začátek: září 1940 | Konec: rok 1948")
    assert.equal(read("1940–?"), "! Začátek: rok 1940 | Konec: neznámý")
    assert.equal(
      read("okolo 1940 – 1948?"),
      "! Začátek: okolo roku 1940 | Konec: neznámý, odhad 1948"
    )
  })

  it("takes a span for a text not finished where one date is wanted", () => {
    const describe = (isLeft: boolean) => {
      const { isWarning, lines } = describeDate("1940–1948", isLeft, true)
      return [isWarning, ...lines]
    }

    assert.deepEqual(describe(false), [
      false,
      "Zatím se to nedá přečíst jako datum.",
    ])
    assert.deepEqual(describe(true), [
      true,
      "Rozmezí se tu nedá uložit. Napiš jedno datum, nebo pole nech prázdné.",
    ])
  })

  it("does not turn a day that never was into another one", () => {
    assert.equal(read("31. 2. 1923"), "Celé datum: 31. února 1923.")
  })

  it("warns about a text it cannot read only when the person has left it", () => {
    assert.equal(read("19"), "Zatím se to nedá přečíst jako datum.")
    assert.equal(
      read("19", true),
      "! Jako datum se to nedá přečíst. Oprav to, nebo text smaž."
    )
    assert.equal(read("", true), read(""))
  })
})