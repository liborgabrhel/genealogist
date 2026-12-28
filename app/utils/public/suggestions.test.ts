import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  findLikelyMeant,
  findSame,
  findSuggestions,
  type Suggestion,
} from "./suggestions.ts"

const values = (counts: Record<string, number>): Suggestion[] =>
  Object.entries(counts).map(([name, useCount]) => ({ name, useCount }))

const TYPES = values({
  Sňatek: 184,
  Narození: 139,
  Zaměstnání: 63,
  Vzdělání: 41,
  Křest: 17,
  "Sňatek — civilní": 12,
  "Oznámení o úmrtí": 4,
  Vzdělní: 1,
  Rozvod: 0,
})

const names = (suggestions: Suggestion[]) => suggestions.map(({ name }) => name)

describe("the values that a text finds", () => {
  it("knows the same value by another case, accents and space around it", () => {
    assert.equal(findSame(TYPES, " SNATEK ")?.name, "Sňatek")
    assert.equal(findSame(TYPES, "Sňat"), undefined)
  })

  it("puts the same one first, then those that start with it, then the others", () => {
    assert.deepEqual(names(findSuggestions(TYPES, "na")), [
      "Narození",
      "Sňatek",
      "Zaměstnání",
      "Sňatek — civilní",
      "Oznámení o úmrtí",
    ])
    assert.deepEqual(
      names(
        findSuggestions(values({ "Křest dítěte": 30, Křest: 17 }), "krest")
      ),
      ["Křest", "Křest dítěte"]
    )
  })
})

describe("a likely typo", () => {
  it("is a new text a letter away from a frequent value", () => {
    assert.deepEqual(names(findLikelyMeant(TYPES, "Zaměstání")), ["Zaměstnání"])
    assert.deepEqual(names(findLikelyMeant(TYPES, "Křet")), ["Křest"])
  })

  it("is not a word nobody has finished yet, nor another word", () => {
    assert.deepEqual(findLikelyMeant(TYPES, "Zaměs"), [])
    assert.deepEqual(findLikelyMeant(TYPES, "Biřmování"), [])
    assert.deepEqual(findLikelyMeant(TYPES, " "), [])
  })

  it("lets two letters differ only in a long word", () => {
    const [short, long] = [values({ Křest: 50 }), values({ Zaměstnání: 50 })]
    assert.deepEqual(findLikelyMeant(short, "Kvet"), [])
    assert.deepEqual(names(findLikelyMeant(long, "Zamestani")), ["Zaměstnání"])
    assert.deepEqual(names(findLikelyMeant(long, "Zamětání")), ["Zaměstnání"])
    assert.deepEqual(findLikelyMeant(long, "Zamětná"), [])
  })

  it("is also a rare value of the archive, and never a frequent or an unused one", () => {
    assert.deepEqual(names(findLikelyMeant(TYPES, "Vzdělní")), ["Vzdělání"])
    assert.deepEqual(findLikelyMeant(TYPES, "Vzdělání"), [])
    const close = (useCount: number, other: number) =>
      names(
        findLikelyMeant(
          values({ Vzdělání: other, Vzdělní: useCount }),
          "Vzdělní"
        )
      )
    assert.deepEqual(close(2, 20), ["Vzdělání"])
    assert.deepEqual(close(2, 19), [])
    assert.deepEqual(close(3, 400), [])
    assert.deepEqual(close(0, 400), [])
  })
})