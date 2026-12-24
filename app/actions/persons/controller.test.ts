import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

describe("adding a person", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  beforeEach(async () => {
    app = await startTestApp()
  })

  afterEach(() => app.close())

  it("saves the person with a new event, which others can be linked to", async () => {
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: "Nováková",
        "eventsToCreate[0].name": "Narození",
        "eventsToCreate[0].type": "birth",
        "eventsToCreate[0].date": "okolo 1950",
      })
    )

    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), "/persons")
    const [cookie = ""] = (response.headers.get("Set-Cookie") ?? "").split(";")
    assert.match(
      await (await app.get("/persons", { Cookie: cookie })).text(),
      /Uloženo — nová osoba Marie Nováková/
    )
    assert.match(await (await app.get("/persons")).text(), /Marie Nováková/)

    const form = await (await app.get("/persons/add-person")).text()
    assert.match(form, /Narození \(okolo 1950\)/)

    const [, eventId = ""] = /<option value="([^"]+)"/.exec(form) ?? []
    const linked = await app.post(
      "/persons/add-person",
      new URLSearchParams([
        ["firstName", "Jan"],
        ["lastName", "Novák"],
        // One event sent twice is one link.
        ["eventsToConnect", eventId],
        ["eventsToConnect", eventId],
      ])
    )
    assert.equal(linked.status, 303)
  })

  it("returns the form with its values and errors and saves nothing", async () => {
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: " ",
        "eventsToCreate[0].name": "Narození",
        "eventsToCreate[0].date": "31. 2. 1950",
      })
    )
    const page = await response.text()

    assert.equal(response.status, 400)
    assert.match(page, /value="Marie"/)
    assert.match(page, /<div>Vyplň příjmení, bez něj osobu nejde uložit\./)
    assert.match(page, /<div>Vyplň toto pole<\/div>/)
    assert.match(page, /value="31\. 2\. 1950"/)
    assert.match(page, /<div>Den 31\.\s2\.\s1950 neexistuje\./)
    assert.match(await (await app.get("/persons")).text(), /žádné osoby/)
  })

  it("refuses an event that does not exist", async () => {
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: "Nováková",
        eventsToConnect: "missing",
      })
    )

    assert.equal(response.status, 400)
    assert.match(await response.text(), /událostí už neexistuje/)
  })
})