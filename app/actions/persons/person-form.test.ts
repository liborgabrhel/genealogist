import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { parsePersonForm } from "./person-form.ts"

function parse(fields: Record<string, string>) {
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.set(name, value)
  return parsePersonForm(form)
}

describe("reading the person form", () => {
  it("takes an unchecked box, which is not sent, for a person not alive", () => {
    const name = { firstName: "Marie", lastName: "Nováková" }

    assert.equal(parse(name).person?.isAlive, false)
    assert.equal(parse({ ...name, isAlive: "on" }).person?.isAlive, true)
  })

  it("trims the texts and takes one of spaces for an empty one", () => {
    const { person } = parse({
      firstName: " Marie ",
      lastName: "Nováková",
      nationality: "  ",
    })

    assert.equal(person?.firstName, "Marie")
    assert.equal(person?.nationality, null)
  })

  it("wants the last name alone", () => {
    const { errors, person } = parse({ firstName: " ", lastName: "Nováková" })

    assert.deepEqual(errors, {})
    assert.equal(person?.firstName, null)
    assert.deepEqual(Object.keys(parse({ firstName: "Marie" }).errors), [
      "lastName",
    ])
  })

  it("takes only a sex the form offers", () => {
    const read = (gender: string) => parse({ gender, lastName: "Nováková" })

    assert.equal(read("female").person?.gender, "female")
    assert.equal(read("").person?.gender, null)
    assert.deepEqual(read("žena").errors, {
      gender: [
        "Původní údaj o pohlaví se nepodařilo převzít. Zkontroluj volbu a znovu ulož formulář.",
      ],
    })
  })
})