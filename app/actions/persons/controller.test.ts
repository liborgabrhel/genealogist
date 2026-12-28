import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

describe("adding a person", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  beforeEach(async () => {
    app = await startTestApp()
  })

  afterEach(() => app.close())

  it("saves the person with a birth, which others can be linked to", async () => {
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: "Nováková",
        "birth.date": "okolo 1950",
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
    assert.match(form, /Narození: Marie Nováková \(okolo 1950\)/)

    const [, eventId = ""] = /<option value="([^"]+)"/.exec(form) ?? []
    const linked = await app.post(
      "/persons/add-person",
      new URLSearchParams([
        ["firstName", "Jan"],
        ["lastName", "Novák"],
        // One event sent twice is one link.
        ["relatedEventsToConnect", eventId],
        ["relatedEventsToConnect", eventId],
      ])
    )
    assert.equal(linked.status, 303)
    // The event is still Marie's alone.
    assert.match(
      await (await app.get("/persons/add-person")).text(),
      /Narození: Marie Nováková \(okolo 1950\)/
    )
  })

  it("keeps one birth of the person's own", async () => {
    const add = async (fields: [string, string][]) => {
      const response = await app.post(
        "/persons/add-person",
        new URLSearchParams([
          ["firstName", "Jan"],
          ["lastName", "Novák"],
          ...fields,
        ])
      )
      return { page: await response.text(), status: response.status }
    }
    assert.equal((await add([["birth.date", "1950"]])).status, 303)

    const form = await (await app.get("/persons/add-person")).text()
    const birthId =
      /<option value="([^"]+)">Narození: Jan/.exec(form)?.[1] ?? ""
    const connected = await add([
      ["ownEventsToConnect", birthId],
      ["birth.date", "1950"],
    ])
    assert.equal(connected.status, 400)
    assert.match(
      connected.page,
      /<div>Jako vlastní nech jen jedno narození\.<\/div>/
    )

    const both = await add([
      ["ownEventsToConnect", birthId],
      ["relatedEventsToConnect", birthId],
    ])
    assert.equal(both.status, 400)
    assert.match(both.page, /<div>Každou událost vyber jen v jednom/)
  })

  it("returns the form with its values and errors and saves nothing", async () => {
    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: " ",
        "birth.date": "31. 2. 1950",
      })
    )
    const page = await response.text()

    assert.equal(response.status, 400)
    assert.match(page, /value="Marie"/)
    assert.match(page, /<div>Vyplň příjmení, bez něj osobu nejde uložit\./)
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
        ownEventsToConnect: "missing",
      })
    )

    assert.equal(response.status, 400)
    assert.match(await response.text(), /událostí už neexistuje/)
  })
})