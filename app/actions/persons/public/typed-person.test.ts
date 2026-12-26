import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { describeTypedPerson, readTypedPerson } from "./typed-person.ts"

function describeForm(fields: Record<string, string>) {
  const formData = new FormData()
  for (const [name, value] of Object.entries(fields)) formData.set(name, value)
  const { years, ...person } = describeTypedPerson(readTypedPerson(formData))
  return { ...person, years: years.text }
}

describe("a new person as the form describes them", () => {
  it("has the name, the sex and the years", () => {
    assert.deepEqual(
      describeForm({
        firstName: " František ",
        lastName: "Novák",
        gender: "male",
        "birth.date": "12. 5. 1898",
        "death.date": "1961",
      }),
      {
        firstName: "František",
        gender: "male",
        lastName: "Novák",
        years: "1898–1961",
      }
    )
  })

  it("has no end while they are living, even with a hidden date of death", () => {
    const fields = { "birth.date": "1935", "death.date": "1961", isAlive: "on" }
    assert.equal(describeForm(fields).years, "1935–")
  })

  it("says nothing of what is missing or cannot be read", () => {
    assert.deepEqual(
      describeForm({ "birth.date": "jaro", "death.date": "1961" }),
      { firstName: null, gender: null, lastName: "", years: "?–1961" }
    )
    assert.equal(describeForm({ "birth.date": "1935–1938" }).years, "?–?")
  })
})