import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "../test-app.server.ts"

describe("choosing a theme", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  before(async () => {
    app = await startTestApp()
  })

  after(() => app.close())

  const choose = (theme: string, headers?: Record<string, string>) =>
    app.post("/theme", new URLSearchParams({ theme }), headers)

  const readColorScheme = async (cookie?: string) => {
    const response = await app.get("/", cookie ? { Cookie: cookie } : undefined)
    return /<meta name="color-scheme" content="([^"]*)"/.exec(
      await response.text()
    )?.[1]
  }

  it("draws the next pages in it", async () => {
    const response = await choose("dark")
    const cookie = response.headers.get("Set-Cookie") ?? ""

    assert.equal(response.status, 303)
    assert.match(cookie, /Max-Age=[1-9]/)
    assert.equal(await readColorScheme(cookie.split(";")[0]), "dark")
  })

  it("follows the system until then, and for a theme it does not know", async () => {
    assert.equal(await readColorScheme(), "light dark")
    assert.equal(
      await readColorScheme("genealogist-theme=purple"),
      "light dark"
    )
  })

  it("forgets it for the system's", async () => {
    const response = await choose("system")

    assert.match(response.headers.get("Set-Cookie") ?? "", /Max-Age=0/)
  })

  it("returns to the page it was chosen on", async () => {
    const page = "http://localhost/persons?page=2"
    const response = await choose("light", { Referer: page })

    assert.equal(response.headers.get("Location"), page)
  })

  it("returns home from anywhere else", async () => {
    for (const page of ["", "https://example.com/persons"]) {
      const response = await choose("light", { Referer: page })

      assert.equal(response.headers.get("Location"), "/")
    }
  })

  it("refuses a theme it does not know", async () => {
    const response = await choose("purple")

    assert.equal(response.status, 400)
    assert.equal(response.headers.get("Set-Cookie"), null)
  })
})