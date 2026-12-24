import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { startTestApp } from "../test-app.server.ts"

describe("the pages", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  before(async () => {
    app = await startTestApp()
  })

  after(() => app.close())

  const pages = [
    ["/", "Přehled"],
    ["/tree/any", "Rodokmen"],
    ["/tree/any/detail/other", "Rodokmen"],
    ["/persons", "Osoby"],
    ["/persons/add-person", "Přidat osobu"],
    ["/persons/edit-person/any", "Upravit osobu"],
    ["/photos", "Fotky"],
    ["/photos/add-photo", "Přidat fotku"],
    ["/photos/edit-photo/any", "Upravit fotku"],
  ] as const

  /** The titles of the page that the skip link leads to. */
  const readTitles = (page: string) => {
    const [, target] = /<a href="#([^"]+)"/.exec(page) ?? []
    const titles = page.matchAll(/<h1 id="([^"]+)"[^>]*>([^<]*)<\/h1>/g)
    return [...titles].map(([, id, title]) => id === target && title)
  }

  for (const [path, title] of pages) {
    it(`draws ${path} under its one title`, async () => {
      const response = await app.get(path)

      assert.equal(response.status, 200)
      assert.deepEqual(readTitles(await response.text()), [title])
    })
  }

  it("answers an unknown address with a 404 page", async () => {
    const response = await app.get("/nope")

    assert.equal(response.status, 404)
    assert.deepEqual(readTitles(await response.text()), ["Stránka neexistuje"])
  })
})