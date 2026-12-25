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
        // The type stands in for the missing name.
        "eventsToCreate[0].name": "",
        "eventsToCreate[0].type": "narozeni ",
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

  it("offers the types there are, with those written since", async () => {
    const readTypes = async () => {
      const form = await (await app.get("/persons/add-person")).text()
      const [, list = ""] = /<datalist[^>]*>(.*?)<\/datalist>/s.exec(form) ?? []
      return [...list.matchAll(/value="([^"]*)"/g)].map(([, name]) => name)
    }
    const builtIn = ["Narození", "Rozvod", "Sňatek", "Stěhování", "Úmrtí"]
    assert.deepEqual(await readTypes(), builtIn)

    const response = await app.post(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: "Nováková",
        "eventsToCreate[0].name": "",
        "eventsToCreate[0].type": "Křest",
        "eventsToCreate[1].name": "Druhý křest",
        "eventsToCreate[1].type": " křest",
      })
    )
    assert.equal(response.status, 303)
    assert.deepEqual(await readTypes(), ["Křest", ...builtIn])
  })

  it("keeps one birth and one death of the person's own", async () => {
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
    const newEvent = (index: number, type: string, isRelated = false) => {
      const fields: [string, string][] = [
        [`eventsToCreate[${index}].name`, ""],
        [`eventsToCreate[${index}].type`, type],
      ]
      if (isRelated) fields.push([`eventsToCreate[${index}].isRelated`, "on"])
      return fields
    }

    const twice = await add([
      ...newEvent(0, "Narození"),
      ...newEvent(1, "narození"),
      ...newEvent(2, "Úmrtí", true),
      ...newEvent(3, "Úmrtí"),
    ])
    assert.equal(twice.status, 400)
    assert.equal(
      twice.page.match(/<div>Jako vlastní nech jen jedno narození\.<\/div>/g)
        ?.length,
      1
    )
    assert.doesNotMatch(twice.page, /jen jedno úmrtí\.<\/div>/)
    // What was ticked stays ticked.
    assert.match(
      twice.page,
      /<input[^>]*(name="eventsToCreate\[2\]\.isRelated"[^>]* checked|checked[^>]*name="eventsToCreate\[2\]\.isRelated")/
    )

    const once = await add([
      ...newEvent(0, "Narození"),
      ...newEvent(1, "Narození", true),
      ...newEvent(2, "Sňatek"),
      ...newEvent(3, "Sňatek"),
    ])
    assert.equal(once.status, 303)

    const form = await (await app.get("/persons/add-person")).text()
    const birthId =
      /<option value="([^"]+)">Narození: Jan/.exec(form)?.[1] ?? ""
    const connected = await add([
      ["ownEventsToConnect", birthId],
      ...newEvent(0, "Narození"),
    ])
    assert.equal(connected.status, 400)
    assert.match(connected.page, /jen jedno narození\.<\/div>/)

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
        ownEventsToConnect: "missing",
      })
    )

    assert.equal(response.status, 400)
    assert.match(await response.text(), /událostí už neexistuje/)
  })
})