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
      gender: "  ",
    })

    assert.equal(person?.firstName, "Marie")
    assert.equal(person?.gender, null)
    assert.deepEqual(parse({ firstName: " ", lastName: "x" }).errors, {
      firstName: ["Vyplň toto pole"],
    })
  })
})