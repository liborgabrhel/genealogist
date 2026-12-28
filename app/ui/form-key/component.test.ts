import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"
import { redirectWithMessage } from "../../utils/message.ts"

describe("the key of a form", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  before(async () => {
    app = await startTestApp()
  })

  after(() => app.close())

  /** The hidden field in each form that saves something. */
  async function readKeys(path: string, headers?: Record<string, string>) {
    const page = await (await app.get(path, headers)).text()
    return page.match(/<input[^>]*name="formKey"[^>]*>/g) ?? []
  }

  for (const path of ["/persons/add-person", "/photos/add-photo"]) {
    it(`is another one each time ${path} is drawn`, async () => {
      const [first = "", ...others] = await readKeys(path)
      const [second = ""] = await readKeys(path)

      assert.match(first, /type="hidden"[^>]* value="[a-z0-9]{24}"/)
      assert.notEqual(first, second)
      assert.deepEqual(others, [])
    })
  }

  it("stays when the page is drawn again, but not on the page a save leads to", async () => {
    const path = "/photos/add-photo?after=1"
    const readAfterSave = (page: string) => {
      const answer = redirectWithMessage(page, {
        text: "Uloženo",
        tone: "info",
      })
      const [cookie = ""] = answer.headers.get("Set-Cookie")!.split(";")
      return readKeys(path, { Cookie: cookie })
    }

    const [redrawn = ""] = await readKeys(path)
    assert.match(redrawn, / data-rmx-preserve-attrs="value"/)
    // The same form can be drawn at an older address before the page a save leads to.
    for (const page of ["/photos", "/photos/add-photo?after=2"]) {
      const [stopped = ""] = await readAfterSave(page)
      assert.match(stopped, / data-rmx-preserve-attrs="value"/)
    }
    const [reached = ""] = await readAfterSave(path)
    assert.doesNotMatch(reached, /preserve/)
  })
})