import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const VIEW = "?search=novot&sort=birth"
const DELETE = "/persons/delete-person/josef-novotny"

describe("deleting a person", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  const send = (method: "GET" | "POST", path: string, cookie = "") =>
    app.fetch(
      new Request(new URL(path, ORIGIN), {
        headers: { Accept: "text/html", Cookie: cookie, Origin: ORIGIN },
        method,
      })
    )

  const read = async (path: string) =>
    toText(await (await send("GET", path)).text())

  /** The page the redirect leads to, with the message in it. */
  async function follow(response: Response) {
    assert.equal(response.status, 303)
    const [cookie] = (response.headers.get("Set-Cookie") ?? "").split(";")
    const page = await send("GET", response.headers.get("Location")!, cookie)
    return (await page.text()).replaceAll("&amp;", "&")
  }

  const readWayBack = (page: string) =>
    /action="(\/persons\/restore-person\/[^"]+)"/.exec(page)?.[1]

  it("asks first, and the way out leads where the question came from", async () => {
    const readWayOut = (page: string) =>
      /data-dialog-close[^>]*href="([^"]+)"/
        .exec(page)?.[1]
        ?.replaceAll("&amp;", "&")
    const fromForm = await send("GET", `${DELETE}${VIEW}&from=form`)
    assert.equal(
      readWayOut(await fromForm.text()),
      `/persons/edit-person/josef-novotny${VIEW}`
    )

    const page = await (await send("GET", DELETE + VIEW)).text()
    assert.equal(readWayOut(page), `/persons/josef-novotny${VIEW}`)
    assert.match(
      toText(page),
      /12 zapsaných vztahů: 2 rodiče, 1 manželství, 9 dětí 3 události: Narození, Stěhování, Úmrtí/
    )
    assert.match(await read("/persons"), /Josef Novotný 1902/)
  })

  it("says it in one sentence when nothing is linked to the person", async () => {
    const text = await read("/persons/delete-person/b-dvorak")
    assert.match(text, /Osoba nemá v archivu žádné zapsané vztahy/)
    assert.doesNotMatch(text, /Co se smaže|Co zůstane|Ostatní osoby/)
  })

  it("deletes and brings back over the same list", async () => {
    const deleted = await send("POST", DELETE + VIEW)
    assert.equal(deleted.headers.get("Location"), `/persons${VIEW}`)
    const list = await follow(deleted)
    assert.match(toText(list), /Smazáno — osoba Josef Novotný/)
    assert.doesNotMatch(list, /\/persons\/josef-novotny/)

    const wayBack = readWayBack(list)!
    assert.ok(wayBack.endsWith(VIEW))
    // A second press answers with what the first one did.
    for (let press = 0; press < 2; press++) {
      const restored = await send("POST", wayBack)
      assert.equal(restored.headers.get("Location"), `/persons${VIEW}`)
      const page = await follow(restored)
      assert.match(toText(page), /Vráceno — osoba Josef Novotný (?!Chybí)/)
      assert.match(page, /\/persons\/josef-novotny/)
    }
  })

  it("offers the same way back when it is sent twice", async () => {
    const first = readWayBack(await follow(await send("POST", DELETE)))
    const second = readWayBack(await follow(await send("POST", DELETE)))
    assert.ok(first)
    assert.equal(second, first)
  })

  it("says that it is too late, and that there is nobody to delete", async () => {
    const page = await follow(await send("POST", "/persons/restore-person/any"))
    assert.match(page, /Smazání už nejde vrátit\./)

    for (const method of ["GET", "POST"] as const) {
      const response = await send(method, "/persons/delete-person/any")
      assert.equal(response.status, 404)
      assert.match(await response.text(), /Osoba neexistuje/)
    }
  })

  it("offers another try when the database is locked", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("locked")
    const refused = await send("POST", `${DELETE}${VIEW}&from=form`)
    assert.equal(refused.status, 503)
    const question = await refused.text()
    assert.match(
      toText(question),
      /Smazat osobu\? ! Smazat se nepovedlo, databázi používá jiný program\. Zkusit znovu/
    )
    // It still knows its way out.
    assert.match(
      question,
      /data-dialog-close[^>]*href="\/persons\/edit-person\/josef-novotny\?/
    )
    app.trouble(undefined)
    const wayBack = readWayBack(
      await follow(await send("POST", DELETE + VIEW))
    )!

    app.trouble("locked")
    const page = await follow(await send("POST", wayBack))
    assert.match(page, /Vrátit se nepovedlo, databázi používá jiný program\./)
    assert.match(page, /Zkusit znovu/)
    assert.equal(readWayBack(page), wayBack)
  })
})

/** What the page says, without its marks. */
function toText(page: string): string {
  return page
    .replaceAll(/<!--.*?-->/gs, "")
    .replaceAll(/<\/?(?:b|span)\b[^>]*>/g, "")
    .replaceAll(/<[^>]*>/g, " ")
    .replaceAll(/\s+/g, " ")
}