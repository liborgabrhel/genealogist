import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"

describe("correcting a person", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  async function request(path: string, fields?: Record<string, string>) {
    const response = await app.fetch(
      new Request(new URL(path, ORIGIN), {
        body: fields && new URLSearchParams(fields),
        headers: { Accept: "text/html", Origin: ORIGIN },
        method: fields ? "POST" : "GET",
      })
    )
    return { page: await response.text(), response }
  }

  const readValue = (page: string, name: string) =>
    new RegExp(`name="${name}"[^>]* value="([^"]*)"`)
      .exec(page)?.[1]
      ?.replaceAll("\u00A0", " ")

  const readChosen = (page: string) =>
    /<input(?=[^>]*name="gender")(?=[^>]*checked)[^>]*value="([^"]*)"/.exec(
      page
    )?.[1]

  it("opens with what the archive has", async () => {
    const { page } = await request("/persons/edit-person/anna-novakova")

    assert.equal(readValue(page, "firstName"), "Anna")
    assert.equal(readValue(page, "birthLastName"), "Novotná")
    assert.equal(readValue(page, "birth\\.date"), "14. 3. 1934")
    assert.equal(readValue(page, "death\\.place"), "Praha")
    assert.equal(readChosen(page), "female")
    assert.doesNotMatch(page, /<input(?=[^>]*name="isAlive")[^>]* checked/)
    assert.doesNotMatch(page, /Další události/)
  })

  it("shows a death nobody knows the date of", async () => {
    const { page } = await request("/persons/edit-person/bozena-novotna")

    assert.equal(readValue(page, "death\\.date"), "neznámé")
    assert.match(page, /událost úmrtí i s poznámkou: datum\u00A0neznámé\./)
  })

  it("saves and says whom", async () => {
    const { response } = await request("/persons/edit-person/petr-novak", {
      firstName: "",
      lastName: "Novák",
      isAlive: "on",
    })

    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), "/persons/petr-novak")
    assert.match(
      decodeURIComponent(response.headers.get("Set-Cookie") ?? ""),
      /Uloženo — osoba Novák"/
    )
  })

  it("comes back with what was typed and asks for the last name", async () => {
    const { page, response } = await request(
      "/persons/edit-person/petr-novak",
      { firstName: "Pavel", lastName: "" }
    )

    assert.equal(response.status, 400)
    assert.equal(readValue(page, "firstName"), "Pavel")
    // Whose form it is does not change before it is saved.
    assert.match(page, /<p>Petr Novák · <code>/)
    assert.match(page, /<div>Vyplň příjmení, bez něj osobu nejde uložit\./)
  })

  it("chooses the recorded sex when the sent one is not offered", async () => {
    const { page, response } = await request(
      "/persons/edit-person/petr-novak",
      { gender: "muž", lastName: "Novák" }
    )

    assert.equal(response.status, 400)
    assert.equal(readChosen(page), "male")
    assert.match(page, /<div>Původní údaj o pohlaví se nepodařilo převzít\./)
  })

  it("keeps the form when the database refuses it", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("locked")
    const { page, response } = await request(
      "/persons/edit-person/petr-novak",
      { firstName: "Pavel", lastName: "Novák" }
    )

    assert.equal(response.status, 503)
    assert.equal(readValue(page, "firstName"), "Pavel")
    assert.match(page, /databázi používá jiný program.*Zkusit znovu/s)
  })

  it("says that a person is not there", async () => {
    const { page, response } = await request("/persons/edit-person/nobody", {
      lastName: "Novák",
    })

    assert.equal(response.status, 404)
    assert.match(page, /Osoba neexistuje/)
  })
})