import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { createFakeGenealogist } from "../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../fake/novotny-family.ts"
import { type Genealogist } from "../genealogist.server.ts"

describe("the pages", () => {
  let genealogist: Genealogist
  const app = {
    get: (path: string) =>
      genealogist.fetch(
        new Request(new URL(path, "http://localhost"), {
          headers: { Accept: "text/html" },
        })
      ),
  }

  before(async () => {
    genealogist = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  after(() => genealogist.close())

  const pages = [
    ["/", "Přehled"],
    ["/tree/anna-novakova", "Rodokmen"],
    ["/persons", "Osoby"],
    ["/persons/add-person", "Osoby"],
    ["/persons/anna-novakova", "Anna Nováková"],
    ["/persons/edit-person/anna-novakova", "Anna Nováková"],
    ["/events", "Události"],
    ["/photos", "Fotky"],
    ["/photos/add-photo", "Nahrát fotku"],
    ["/photos/edit-photo/anna-svatebni-portret", "Upravit fotku"],
  ] as const

  const missing = [
    ["/tree/any", "Osoba neexistuje", "/persons"],
    ["/persons/any", "Osoba neexistuje", "/persons"],
    ["/persons/edit-person/any", "Osoba neexistuje", "/persons"],
    ["/photos/edit-photo/any", "Fotka neexistuje", "/photos"],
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

  for (const [path, title] of [
    ["/persons/add-person", "Přidat osobu"],
    ["/persons/edit-person/anna-novakova", "Upravit osobu"],
  ] as const) {
    it(`draws ${path} as a dialog over a page nobody can reach`, async () => {
      const page = await (await app.get(path)).text()

      const [, titleId] = /<dialog[^>]* aria-labelledby="([^"]+)"/.exec(page)!
      assert.match(page, new RegExp(`<h2 id="${titleId}"[^>]*>${title}</h2>`))
      assert.match(page, new RegExp(`<title>Genealogist \\| ${title}</title>`))
      assert.match(page, /<dialog[^>]* open/)
      for (const part of ["a", "aside", "main"]) {
        assert.match(page, new RegExp(`<${part} [^>]*inert`), part)
      }
    })
  }

  for (const [path, title, list] of missing) {
    it(`leads from ${path} back to the list`, async () => {
      const response = await app.get(path)
      const page = await response.text()

      assert.equal(response.status, 404)
      assert.deepEqual(readTitles(page), [title])
      assert.match(page, /Záznam <code>any<\/code> byl smazán/)
      assert.match(page, new RegExp(`<a href="${list}">Zpět na seznam`))
    })
  }

  it("shortens a long id to its two ends", async () => {
    const page = await app.get("/persons/edit-person/cm5xq2v8k0000356oh1zt904")

    assert.match(await page.text(), /<code>cm5x…904<\/code>/)
  })

  it("answers an unknown address with a 404 page", async () => {
    const response = await app.get("/nope")

    assert.equal(response.status, 404)
    assert.deepEqual(readTitles(await response.text()), ["Stránka neexistuje"])
  })
})