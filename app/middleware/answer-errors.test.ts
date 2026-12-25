import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { NOVOTNY_FAMILY } from "../fake/novotny-family.ts"
import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../fake/fake-genealogist.server.ts"

const ORIGIN = "http://localhost"

describe("a page that failed", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  function send(path: string, init: RequestInit = {}) {
    const headers = { Accept: "text/html", Origin: ORIGIN, ...init.headers }
    return app.fetch(new Request(new URL(path, ORIGIN), { ...init, headers }))
  }

  it("names the file, the code and the way to try again when the database cannot be read", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("unreadable")
    const response = await send("/persons?order=name")
    const page = await response.text()

    assert.equal(response.status, 503)
    assert.match(page, /<h1[^>]*>Databáze není dostupná<\/h1>/)
    assert.match(page, /<code>genealogist-[0-9a-f]{8}\.sqlite<\/code>/)
    assert.match(page, /SQLITE_LOCKED: database schema is locked/)
    assert.match(page, /href="[^"]*\/persons\?order=name"[^>]*>Zkusit znovu/)
    // The panel stays, without the numbers nobody could count.
    assert.match(page, /<nav aria-label="Části archivu"/)

    app.trouble(undefined)
    assert.equal((await send("/persons")).status, 200)
  })

  it("leads back to the page a failed form was sent from", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("unreadable")
    const page = await (
      await send("/persons/add-person", {
        body: new URLSearchParams({
          ownEventsToConnect: "any",
          firstName: "Marie",
          lastName: "Zkušební",
        }),
        headers: { Referer: `${ORIGIN}/persons/add-person?from=form` },
        method: "POST",
      })
    ).text()

    assert.match(page, /href="[^"]*\?from=form"[^>]*>Zkusit znovu/)
  })

  it("says no more than that when the error is another one", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("broken")
    const response = await send("/")
    const page = await response.text()

    assert.equal(response.status, 500)
    assert.match(page, /<h1[^>]*>Něco se pokazilo<\/h1>/)
    assert.doesNotMatch(page, /no such table/)
  })

  it("answers what is no page in plain text", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("unreadable")
    const response = await send("/resources/photos/anna-svatebni-portret", {
      headers: { Accept: "image/*" },
    })

    assert.equal(response.status, 503)
    assert.match(response.headers.get("Content-Type") ?? "", /^text\/plain/)
  })
})