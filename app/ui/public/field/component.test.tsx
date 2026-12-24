import * as assert from "remix/assert"
import { renderToString } from "remix/component/server"
import { describe, it } from "remix/test"

import { FieldInput } from "../field-input/component.tsx"
import { FieldLabel } from "../field-label/component.tsx"
import { Field } from "./component.tsx"

/** The field of a surname, drawn with the given props. */
async function draw(props: {
  describedBy?: string
  errors?: string[]
  hint?: string
  isRequired?: boolean
}) {
  const html = await renderToString(
    <Field {...props}>
      <FieldLabel>Příjmení</FieldLabel>
      <FieldInput name="lastName" />
    </Field>
  )
  const [input = ""] = /<input[^>]*>/.exec(html) ?? []
  const read = (name: string) =>
    new RegExp(` ${name}="([^"]*)"`).exec(input)?.[1]
  const describedBy = read("aria-describedby")
  const [, note = ""] =
    new RegExp(`<div[^>]*id="${describedBy}"[^>]*>(.*)</div></div>`).exec(
      html
    ) ?? []

  return {
    describedBy,
    isInvalid: read("aria-invalid"),
    isNamed: html.includes(`for="${read("id")}"`),
    isRequired: / required/.test(input),
    note: note.replaceAll(/<[^>]*>/g, "|"),
  }
}

describe("a field", () => {
  it("names its control and describes it with the hint", async () => {
    const field = await draw({ hint: "Podle matriky.", isRequired: true })

    assert.equal(field.isNamed, true)
    assert.equal(field.isRequired, true)
    assert.equal(field.isInvalid, undefined)
    assert.equal(field.note, "Povinné. Podle matriky.")
  })

  it("describes the control with the error in place of the hint", async () => {
    const field = await draw({
      errors: ["Vyplň příjmení."],
      hint: "Podle matriky.",
      isRequired: true,
    })

    assert.equal(field.isInvalid, "true")
    assert.equal(field.note, "|Vyplň příjmení.|")
  })

  it("adds what else describes the control after the note", async () => {
    const other = { describedBy: "other" }

    assert.match(
      (await draw({ ...other, hint: "Podle matriky." })).describedBy ?? "",
      /^field-\S+-note other$/
    )
    assert.equal((await draw(other)).describedBy, "other")
  })

  it("points at nothing when there is nothing to say", async () => {
    const field = await draw({ errors: [] })

    assert.equal(field.describedBy, undefined)
    assert.equal(field.isInvalid, undefined)
    assert.equal(field.isRequired, false)
  })
})