import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import {
  adopt,
  choose,
  explainOmission,
  findPersons,
  moveActive,
} from "./picker-state.ts"

const person = (
  id: string,
  firstName: string | null,
  lastName: string,
  birthLastName: string | null = null
): PersonChoice => ({
  id,
  firstName,
  lastName,
  birthLastName,
  role: null,
  gender: null,
  isLiving: false,
  years: { text: "?–?", spoken: "", isIncomplete: true },
  birthPlace: null,
  childCount: 0,
})

describe("the state of a person picker", () => {
  it("finds a person by a part of any name, blind to accents and case", () => {
    const persons = [
      person("anna", "Anna", "Nováková", "Novotná"),
      person("josef", "Josef", "Novotný"),
      person("maly", null, "Malý"),
    ]
    const find = (search: string) =>
      findPersons(persons, search).map(({ id }) => id)

    assert.deepEqual(find(" novotn "), ["anna", "josef"])
    assert.deepEqual(find("NOVOTNY jos"), ["josef"])
    assert.deepEqual(find("maly"), ["maly"])
    assert.deepEqual(find(""), ["anna", "josef", "maly"])
    assert.deepEqual(find("kovář"), [])
  })

  it("explains why somebody the archive has is not offered", () => {
    const omission = {
      persons: [person("josef", "Josef", "Novotný")],
      sentence: "Left out",
    }
    const subject = {
      persons: [person("anna", "Anna", "Nováková", "Novotná")],
      sentence: "The subject",
    }
    const explain = (search: string, foundCount: number) =>
      explainOmission(search, foundCount, { omission, subject })

    assert.equal(explain("josef", 0), "Left out")
    assert.equal(explain("josef", 2), "Left out")
    assert.equal(explain("novotn", 0), "Left out")
    assert.equal(explain("anna", 0), "The subject")
    assert.equal(explain("anna", 1), undefined)
    assert.equal(explain("kovář", 0), undefined)
    assert.equal(explain(" ", 0), undefined)
    assert.equal(explainOmission("josef", 0, {}), undefined)
  })

  it("moves among the options round and round", () => {
    assert.equal(moveActive(undefined, 1, 3), 0)
    assert.equal(moveActive(undefined, -1, 3), 2)
    assert.equal(moveActive(2, 1, 3), 0)
    assert.equal(moveActive(0, -1, 3), 2)
    assert.equal(moveActive(undefined, 1, 0), undefined)
  })

  it("puts the last chosen one first, and in the place of the only one", () => {
    assert.deepEqual(choose(["a"], "b", false), ["b", "a"])
    assert.deepEqual(choose(["b", "a"], "a", false), ["b", "a"])
    assert.deepEqual(choose(["a"], "b", true), ["b"])
  })

  it("keeps the order of those the page returns", () => {
    assert.deepEqual(adopt(["c", "a", "b"], ["a", "c", "d"]), ["c", "a", "d"])
  })
})