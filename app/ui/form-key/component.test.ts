import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"
import { toMessageCookie } from "../../utils/message.ts"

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

  it("stays when the page is drawn again, but not after a save", async () => {
    const path = "/photos/add-photo"
    const [cookie = ""] = toMessageCookie({
      text: "Uloženo",
      tone: "info",
    }).split(";")

    const [redrawn = ""] = await readKeys(path)
    const [afterSave = ""] = await readKeys(path, { Cookie: cookie })
    assert.match(redrawn, / data-rmx-preserve-attrs="value"/)
    assert.doesNotMatch(afterSave, /preserve/)
  })
})