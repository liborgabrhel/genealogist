import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const VIEW = "?search=novak&sort=birth&order=descending"
const FORMS = ["/persons/add-person", "/persons/edit-person/petr-novak"]

describe("the list under the form of a person", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  const send = (path: string, fields?: Record<string, string>) =>
    app.fetch(
      new Request(new URL(path, ORIGIN), {
        body: fields && new URLSearchParams(fields),
        headers: { Accept: "text/html", Origin: ORIGIN },
        method: fields ? "POST" : "GET",
      })
    )

  /** Fails unless the page has the found list, and every way out of the form leads back to it. */
  async function checkPage(response: Response, path: string) {
    const page = (await response.text()).replaceAll("&amp;", "&")
    assert.ok(page.includes("/persons/edit-person/eva-novakova"))
    assert.ok(!page.includes("/persons/edit-person/terezie-novotna"))
    assert.ok(page.includes(`action="${path}${VIEW}"`))
    const links = page.match(/<a(?=[^>]*data-dialog-close)[^>]*>/g) ?? []
    assert.ok(links.length > 0)
    for (const link of links) {
      assert.ok(link.includes(`href="/persons${VIEW}"`), link)
    }
  }

  it("is the one the form was opened from", async () => {
    for (const path of FORMS) await checkPage(await send(path + VIEW), path)
  })

  it("stays when the form comes back", async () => {
    for (const path of FORMS) {
      const response = await send(path + VIEW, { lastName: "" })
      assert.equal(response.status, 400)
      await checkPage(response, path)
    }
  })

  it("is what a save leads back to", async () => {
    for (const path of FORMS) {
      const response = await send(path + VIEW, { lastName: "Novák" })
      assert.equal(response.status, 303)
      assert.equal(response.headers.get("Location"), `/persons${VIEW}`)
    }
  })
})