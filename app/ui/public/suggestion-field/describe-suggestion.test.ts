import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { speakFound, speakUse } from "./describe-suggestion.ts"

const notFound = "Takový typ v archivu není."
const speak = (foundCount: number, similar: string[] = [], hasValues = true) =>
  speakFound(
    foundCount,
    similar.map((name) => ({ name, useCount: 50 })),
    { hasValues, notFound }
  )

describe("what a screen reader says of the suggestions", () => {
  it("says how often a value is used", () => {
    const use = (useCount: number) => speakUse({ name: "Křest", useCount })
    assert.equal(use(0), "zatím nepoužito")
    assert.equal(use(1), "použito jednou")
    assert.equal(use(4), "použito čtyřikrát")
    assert.equal(use(5), "použito 5krát")
  })

  it("counts what was found", () => {
    assert.equal(speak(1), "Nalezena 1 shoda")
    assert.equal(speak(2), "Nalezeny 2 shody")
    assert.equal(speak(5), "Nalezeno 5 shod")
  })

  it("says what is similar, or how to come back to all the values", () => {
    assert.equal(
      speak(0, ["Zaměstnání"]),
      `${notFound} Podobný zápis: Zaměstnání.`
    )
    assert.equal(
      speak(0, ["Křest", "Křty"]),
      `${notFound} Podobné zápisy: Křest, Křty.`
    )
    assert.equal(
      speak(0),
      `${notFound} Smaž text v poli a uvidíš celou nabídku.`
    )
    assert.equal(speak(0, [], false), notFound)
  })
})