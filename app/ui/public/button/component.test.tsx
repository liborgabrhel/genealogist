import * as assert from "remix/assert"
import { type RemixNode } from "remix/component"
import { renderToString } from "remix/component/server"
import { describe, it } from "remix/test"

import { Button } from "./component.tsx"

/** The element alone: the styles before it name every state. */
async function draw(button: RemixNode) {
  const html = await renderToString(button)
  return html.slice(html.indexOf("<button"))
}

describe("a button", () => {
  it("is a secondary one of the middle size that sends no form", async () => {
    const html = await draw(<Button>Zrušit</Button>)

    assert.match(html, /type="button"/)
    assert.match(html, /data-variant="secondary"/)
    assert.match(html, /data-size="medium"/)
    assert.doesNotMatch(html, /aria-busy/)
  })

  it("holds the words of its wait before it waits, so it keeps its width", async () => {
    const drawSave = (isWaiting: boolean) =>
      draw(
        <Button isWaiting={isWaiting} waitingLabel="Ukládání…">
          Uložit
        </Button>
      )
    const still = await drawSave(false)
    const waiting = await drawSave(true)

    assert.doesNotMatch(still, /aria-busy/)
    assert.match(waiting, /aria-busy="true"/)
    // It stays in the order of the keyboard.
    assert.doesNotMatch(waiting, / disabled/)
    for (const html of [still, waiting]) {
      assert.match(html, /Uložit/)
      assert.match(html, /Ukládání…/)
    }
  })
})