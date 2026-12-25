import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"
import { type Message, toMessageCookie } from "../../utils/message.ts"

describe("the messages of a page", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  before(async () => {
    app = await startTestApp()
  })

  after(() => app.close())

  async function open(message: Message, path = "/persons") {
    const [cookie = ""] = toMessageCookie(message).split(";")
    const response = await app.get(path, { Cookie: cookie })
    return { page: await response.text(), response }
  }

  it("has both regions before there is a message", async () => {
    const page = await (await app.get("/persons")).text()

    assert.match(page, /<div role="status"><\/div>/)
    assert.match(page, /<div role="alert"><\/div>/)
    assert.doesNotMatch(page, / data-message=/)
  })

  it("shows a message once and forgets it", async () => {
    const { page, response } = await open({ text: "Uloženo", tone: "info" })

    assert.match(page, /role="status"><div[^>]* data-stay="short"/)
    assert.match(page, /aria-label="Zavřít"/)
    assert.match(
      response.headers.get("Set-Cookie") ?? "",
      /^genealogist-message=; HttpOnly; Max-Age=0;/
    )
  })

  it("keeps one with an action longer", async () => {
    const { page } = await open({
      action: { label: "Vrátit", path: "/undo" },
      text: "Smazáno — osoba Josef Novotný",
      tone: "success",
    })

    assert.match(page, /role="status"><div[^>]* data-stay="long"/)
    assert.match(page, /<form[^>]*action="\/undo"/)
    assert.doesNotMatch(page, /aria-label="Zavřít"/)
  })

  it("keeps one longer for every note, and lets it be closed", async () => {
    const { page } = await open({
      notes: [{ text: "První." }, { text: "Druhá." }],
      text: "Uloženo",
      tone: "info",
    })
    const [element = ""] = /<div[^>]* data-message=[^>]*>/.exec(page) ?? []

    assert.match(element, / data-notes="2"/)
    assert.match(element, / data-stay="notes"/)
    assert.match(page, /<li>První\.<\/li><li>Druhá\.<\/li>/)
    assert.match(page, /aria-label="Zavřít"/)
  })

  it("lets a failure stay, in the region that is read at once", async () => {
    const { page } = await open({ text: "Nahrání selhalo", tone: "danger" })
    const [element = ""] = /<div[^>]* data-message=[^>]*>/.exec(page) ?? []

    assert.match(page, /role="alert"><div[^>]* data-tone="danger"/)
    assert.doesNotMatch(element, /data-stay/)
  })

  it("waits for a page when the answer is none", async () => {
    const { response } = await open(
      { text: "Uloženo", tone: "info" },
      "/resources/photos/missing"
    )

    assert.equal(response.headers.get("Set-Cookie"), null)
  })
})