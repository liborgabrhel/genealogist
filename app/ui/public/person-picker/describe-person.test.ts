import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { speakPerson, writeOption } from "./describe-person.ts"

const JOSEF: PersonChoice = {
  id: "josef",
  firstName: "Josef",
  lastName: "Novotný",
  birthLastName: null,
  role: null,
  gender: "male",
  isLiving: false,
  years: {
    text: "1902–1978",
    spoken: "narození 1902, úmrtí 1978",
    isIncomplete: false,
  },
  birthPlace: "Kutná Hora",
  childCount: 8,
}

describe("a person written as one text", () => {
  it("says what tells them from a namesake", () => {
    assert.equal(
      writeOption(JOSEF),
      "Josef Novotný (1902–1978, Kutná Hora, 8 dětí)"
    )
    assert.equal(
      writeOption({
        ...JOSEF,
        firstName: "Marie",
        lastName: "Novotná",
        birthLastName: "Dvořáková",
        childCount: 1,
      }),
      "Marie Novotná (roz. Dvořáková, 1902–1978, Kutná Hora, 1 dítě)"
    )
  })

  it("names what the archive lacks, and is silent about children it does not know", () => {
    assert.equal(
      writeOption({
        ...JOSEF,
        firstName: null,
        lastName: "Malý",
        role: "otec osoby Alois Malý",
        birthPlace: null,
        childCount: 0,
      }),
      "Malý (otec osoby Alois Malý, 1902–1978, místo neuvedeno)"
    )
  })

  it("is read with the years in words", () => {
    assert.equal(speakPerson(JOSEF), "Josef Novotný, narození 1902, úmrtí 1978")
  })
})