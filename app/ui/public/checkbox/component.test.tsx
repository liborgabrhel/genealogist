import * as assert from "remix/assert"
import { renderToString } from "remix/component/server"
import { describe, it } from "remix/test"

import { Field } from "../field/component.tsx"
import { Checkbox } from "./component.tsx"

function readInput(html: string): string {
  return /<input[^>]*>/.exec(html)?.[0] ?? ""
}

describe("a checkbox", () => {
  it("is named by its children and needs no field", async () => {
    const html = await renderToString(
      <Checkbox name="isAlive">Žijící</Checkbox>
    )

    assert.match(html, /<label[^>]*><input[^>]*>Žijící<\/label>/)
    assert.doesNotMatch(readInput(html), /aria-/)
  })

  it("is described by the hint or the error of its field", async () => {
    for (const note of [{ hint: "Pomůcka." }, { errors: ["Chyba."] }]) {
      const html = await renderToString(
        <Field {...note}>
          <Checkbox name="isAlive">Žijící</Checkbox>
        </Field>
      )
      const [, id] = / aria-describedby="([^"]+)"/.exec(readInput(html)) ?? []

      assert.ok(id !== undefined && html.includes(` id="${id}"`))
      assert.equal(
        readInput(html).includes(' aria-invalid="true"'),
        "errors" in note
      )
    }
  })
})