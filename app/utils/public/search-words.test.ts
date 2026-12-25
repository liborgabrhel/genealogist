import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { hasWords, readSearchWords } from "./search-words.ts"

const NAMES = ["Růžena", "Hájková", null]

const isFound = (search: string) => hasWords(NAMES, readSearchWords(search))

describe("the words of a search", () => {
  it("finds a part of any name, blind to accents and case", () => {
    assert.equal(isFound("ruz"), true)
    assert.equal(isFound("HÁJ"), true)
    assert.equal(isFound("  hajkova   ruzena "), true)
  })

  it("wants every word in a name", () => {
    assert.equal(isFound("ruzena novotna"), false)
  })

  it("finds everybody when nothing is searched for", () => {
    assert.equal(isFound(""), true)
    assert.equal(isFound("  "), true)
  })
})