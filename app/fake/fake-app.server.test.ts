import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { type Genealogist } from "../genealogist.server.ts"
import { CONTROLS_PATH, createFakeApp } from "./fake-app.server.ts"

const ORIGIN = "http://127.0.0.1:44510"
const SLOW_ANSWER = 50

describe("the fake app", () => {
  let app: Genealogist

  beforeEach(async () => {
    app = await createFakeApp({ nodeEnv: "test", slowAnswer: SLOW_ANSWER })
  })

  afterEach(() => app.close())

  function send(path: string, init: RequestInit = {}) {
    const headers = { Accept: "text/html", Origin: ORIGIN, ...init.headers }
    return app.fetch(new Request(new URL(path, ORIGIN), { ...init, headers }))
  }

  async function read(path: string) {
    return (await send(path)).text()
  }

  function choose(name: string, value: string) {
    return send(`${CONTROLS_PATH}/${name}`, {
      method: "POST",
      body: new URLSearchParams({ [name]: value }),
    })
  }

  function addPerson(firstName: string) {
    return send("/persons/add-person", {
      method: "POST",
      body: new URLSearchParams({ firstName, lastName: "Zkušební" }),
    })
  }

  it("starts on the Novotný family", async () => {
    assert.match(await read("/persons"), /Anna Nováková/)
    assert.match(await read("/photos"), /Neurčená skupina před kostelem/)
  })

  it("serves the files of the family", async () => {
    const photo = await send("/resources/photos/anna-svatebni-portret")

    assert.equal(photo.status, 200)
    assert.equal(photo.headers.get("Content-Type"), "image/png")
  })

  it("changes to an empty and to a large archive", async () => {
    const response = await choose("archive", "empty")
    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), CONTROLS_PATH)
    assert.match(await read("/persons"), /žádné osoby/)
    assert.match(await read("/photos"), /žádné fotky/)

    await choose("archive", "large")
    const persons = await read("/persons")
    assert.equal(persons.match(/Horák|Beneš|Čern|Kučer/g)?.length, 248)
  })

  it("forgets what was added when the archive is reset", async () => {
    assert.equal((await addPerson("Přidaná")).status, 303)
    assert.match(await read("/persons"), /Přidaná/)

    await choose("archive", "novotny")

    const persons = await read("/persons")
    assert.doesNotMatch(persons, /Přidaná/)
    assert.match(persons, /Anna Nováková/)
  })

  it("refuses to save while the database is locked, and still reads it", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    await choose("trouble", "locked")

    const refused = await addPerson("Odmítnutá")
    assert.equal(refused.status, 503)
    assert.match(await refused.text(), /databázi používá jiný program/)
    assert.match(await read("/persons"), /Anna Nováková/)

    await choose("trouble", "none")
    assert.equal((await addPerson("Uložená")).status, 303)
  })

  it("keeps the database locked when the archive changes", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    await choose("trouble", "locked")
    await choose("archive", "empty")

    assert.equal((await addPerson("Odmítnutá")).status, 503)
  })

  it("cannot read the database, until it can again", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    await choose("trouble", "unreadable")
    assert.match(await read("/persons"), /Databáze není dostupná/)

    await choose("trouble", "locked")
    assert.match(await read("/persons"), /Anna Nováková/)
  })

  it("leaves a message on the list of persons", async () => {
    const response = await choose("message", "failed")

    assert.equal(response.headers.get("Location"), "/persons")
    assert.match(
      response.headers.get("Set-Cookie") ?? "",
      /^genealogist-message=/
    )
    assert.equal((await choose("message", "other")).status, 400)
  })

  it("fails on every page, but not on its scripts", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    await choose("trouble", "broken")

    for (const path of ["/", "/persons", "/persons/add-person", "/photos"]) {
      const page = await send(path)
      assert.equal(page.status, 500)
      assert.match(await page.text(), /Nastala neočekávaná chyba/)
    }

    const script = await send("/favicon.ico", {
      headers: { "Sec-Fetch-Dest": "script" },
    })
    assert.equal(script.status, 200)
  })

  it("answers slowly", async () => {
    await choose("trouble", "slow")

    const start = performance.now()
    assert.match(await read("/persons"), /Anna Nováková/)
    // A timer may fire a fraction of a millisecond early.
    assert.ok(performance.now() - start >= SLOW_ANSWER - 1)
  })

  it("marks the current choices on its controls", async () => {
    await choose("trouble", "slow")
    const controls = await read(CONTROLS_PATH)

    // Compared by a boolean, because a failed match would print the whole page.
    assert.ok(/disabled>\s*The Novotný family/.test(controls))
    assert.ok(/disabled>\s*Answers slowly/.test(controls))
    assert.equal(controls.match(/← now/g)?.length, 2)
  })

  it("refuses a choice and an address it does not know", async () => {
    assert.equal((await choose("archive", "other")).status, 400)
    assert.equal((await choose("trouble", "other")).status, 400)
    assert.equal((await choose("other", "other")).status, 404)
    assert.equal((await send(`${CONTROLS_PATH}/archive`)).status, 404)
  })
})