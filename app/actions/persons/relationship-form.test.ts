import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { EMPTY_PERSON } from "./person-form.ts"
import {
  parseRelationshipForm,
  readRelationshipValues,
} from "./relationship-form.ts"

/** The form as a browser sends it, with what the test needs changed. */
function fillForm(fields: Record<string, string>) {
  const formData = new FormData()
  const filled = { role: "parent", relative: "marie", note: "", ...fields }
  for (const [name, value] of Object.entries(filled)) formData.set(name, value)
  return formData
}

const readType = (fields: Record<string, string>) =>
  parseRelationshipForm(fillForm(fields), "anna").relationship?.type

describe("the form of a relationship", () => {
  it("says what the other person is to the one it was opened for", () => {
    assert.deepEqual(
      parseRelationshipForm(fillForm({ note: " Podle matriky " }), "anna"),
      {
        errors: {},
        relationship: {
          personId: "anna",
          relativeId: "marie",
          type: "parent",
          note: "Podle matriky",
        },
      }
    )
  })

  it("tells the kinds of a partner, who may be a former one", () => {
    for (const type of ["spouse", "partner", "ex-spouse", "ex-partner"]) {
      assert.equal(readType({ role: "partner", partnership: type }), type)
    }
  })

  it("leaves out what belongs to a partner at another role", () => {
    const fields = { role: "sibling", partnership: "ex-spouse" }
    assert.equal(readType(fields), "sibling")
  })

  it("makes a step-relative of a parent and a child, when asked to", () => {
    const readAsStep = (role: string) =>
      readType({ role, partnership: "spouse", saveAsStep: "yes" })
    assert.equal(readAsStep("parent"), "step-parent")
    assert.equal(readAsStep("child"), "step-child")
    assert.equal(readAsStep("sibling"), "sibling")
    assert.equal(readAsStep("partner"), "spouse")
  })

  it("asks for every answer that is missing or unknown", () => {
    const readErrors = (fields: Record<string, string>) =>
      Object.keys(parseRelationshipForm(fillForm(fields), "anna").errors)
    assert.deepEqual(readErrors({ role: "", relative: "" }), [
      "role",
      "relative",
    ])
    assert.deepEqual(readErrors({ role: "uncle" }), ["role"])
    assert.deepEqual(readErrors({ role: "partner" }), ["partnership"])
    assert.deepEqual(readErrors({ role: "partner", relative: "" }), [
      "partnership",
      "relative",
    ])
  })

  it("reads a new person instead of the chosen one, without what belongs to the relationship", () => {
    const { errors, relationship } = parseRelationshipForm(
      fillForm({
        relativeSource: "new",
        firstName: "Marie",
        lastName: "Nová",
        gender: "female",
        "birth.date": "1850",
        note: "Podle matriky",
      }),
      "anna"
    )
    assert.deepEqual(errors, {})
    assert.ok(relationship !== undefined && "newRelative" in relationship)
    assert.ok(!("relativeId" in relationship))
    assert.equal(relationship.note, "Podle matriky")
    const { birth, firstName, gender, isAlive, lastName, note } =
      relationship.newRelative
    assert.deepEqual(
      { firstName, gender, isAlive, lastName, note },
      {
        firstName: "Marie",
        gender: "female",
        isAlive: false,
        lastName: "Nová",
        note: null,
      }
    )
    assert.equal(birth.date?.start.year, 1850)
  })

  it("asks only for what the chosen way of the other person needs", () => {
    const readErrors = (fields: Record<string, string>) =>
      Object.keys(parseRelationshipForm(fillForm(fields), "anna").errors)
    assert.deepEqual(readErrors({ relativeSource: "new", relative: "" }), [
      "lastName",
    ])
    assert.deepEqual(
      readErrors({
        relativeSource: "new",
        lastName: "Nová",
        "birth.date": "jaro",
      }),
      ["birth.date"]
    )
    assert.deepEqual(readErrors({ relative: "", "birth.date": "jaro" }), [
      "relative",
    ])
  })

  it("comes back with what was answered", () => {
    const fields = {
      role: "partner",
      relativeSource: "new",
      lastName: "Nová",
      note: "Zkouška",
    }
    assert.deepEqual(readRelationshipValues(fillForm(fields)), {
      role: "partner",
      partnership: "",
      relativeSource: "new",
      relative: "marie",
      newRelative: { ...EMPTY_PERSON, isAlive: false, lastName: "Nová" },
      note: "Zkouška",
    })
  })
})