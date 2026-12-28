import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const WEDDING = "/persons/edit-event/josef-novotny/svatba-novotnych"
const MEETING = "/persons/edit-event/vojtech-novotny/rodinny-sraz"
const FUNERAL = "/persons/edit-event/anna-novakova/pohreb-anny"

const WEDDING_FIELDS: [string, string][] = [
  ["type", "Sňatek"],
  ["date", "12. 5. 1923"],
  ["owners", "josef-novotny"],
  ["owners", "marie-novotna"],
]

describe("correcting an event", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  async function request(path: string, init: RequestInit = {}) {
    const headers = new Headers({ Accept: "text/html", Origin: ORIGIN })
    for (const [name, value] of new Headers(init.headers)) {
      headers.set(name, value)
    }
    const response = await app.fetch(
      new Request(new URL(path, ORIGIN), { ...init, headers })
    )
    const [cookie = ""] = (response.headers.get("Set-Cookie") ?? "").split(";")
    return {
      cookie,
      location: response.headers.get("Location") ?? "",
      page: await response.text(),
      status: response.status,
    }
  }

  const send = (path: string, fields: [string, string][]) =>
    request(path, { body: new URLSearchParams(fields), method: "POST" })

  /** Saves the correction and opens the page it leads to. */
  async function sendAndFollow(path: string, fields: [string, string][]) {
    const { cookie, location, page, status } = await send(path, fields)
    assert.equal(status, 303, page)
    const next = await request(location, { headers: { Cookie: cookie } })
    return { location, text: readText(next.page) }
  }

  const readText = (page: string) =>
    page
      .replaceAll("\u00a0", " ")
      .replaceAll(/<!--.*?-->/gs, "")
      .replaceAll(/(\s*<[^>]+>\s*)+/g, "|")

  const readValue = (page: string, name: string) => {
    const [input = ""] =
      new RegExp(`<input[^>]* name="${name}"[^>]*>`).exec(page) ?? []
    return / value="([^"]*)"/.exec(input)?.[1] ?? ""
  }

  /** What is chosen in a field of persons or beside one of them. */
  const readChosen = (page: string, name: string) => {
    const [select = ""] =
      new RegExp(`<select[^>]* name="${name}"[^>]*>.*?</select>`, "s").exec(
        page
      ) ?? []
    return (select.match(/<option[^>]*>/g) ?? [])
      .filter((option) => / selected/.test(option))
      .map((option) => / value="([^"]*)"/.exec(option)?.[1])
  }

  it("opens from the timeline with what the archive has", async () => {
    const person = await request("/persons/josef-novotny?search=novot")
    assert.match(
      person.page,
      /href="\/persons\/edit-event\/josef-novotny\/svatba-novotnych\?search=novot"/
    )
    assert.ok(
      readText(person.page).includes(
        "|Upravit|událost: Sňatek: Marie Novotná, 12. 5. 1923|"
      )
    )

    const { page } = await request(WEDDING)
    assert.equal(readValue(page, "type"), "Sňatek")
    assert.equal(readValue(page, "date"), "12. 5. 1923")
    assert.deepEqual(readChosen(page, "owners").toSorted(), [
      "josef-novotny",
      "marie-novotna",
    ])
    const text = readText(page)
    assert.ok(
      text.includes("|Sňatek: Marie Novotná, Josef Novotný ·|12. 5. 1923|")
    )
    assert.ok(
      text.includes("Změna se projeví na časové ose všech připojených osob.")
    )
    assert.ok(!text.includes("|Popis|"))
    assert.ok(!text.includes("|Bez zařazení|"))
  })

  it("closes the form and shows the years everywhere", async () => {
    const path = "/persons/edit-event/josef-novotny"
    const { page } = await request("/persons/josef-novotny")
    const [, birthId] =
      /edit-event\/josef-novotny\/([a-z0-9]{24})"[^>]*>Upravit.{0,300}?událost: Narození,/s.exec(
        page
      )!
    const { location, text } = await sendAndFollow(`${path}/${birthId}`, [
      ["type", "Narození"],
      ["date", "1899"],
      ["owners", "josef-novotny"],
    ])

    assert.equal(location, "/persons/josef-novotny")
    assert.ok(text.includes("Uloženo — Narození: Josef Novotný"))
    assert.ok(text.includes("|1899|"))
    for (const other of ["/persons?search=josef", "/tree/josef-novotny"]) {
      const shown = readText((await request(other)).page)
      assert.match(shown, /1899/, other)
    }
  })

  it("asks where those belong whom nobody has placed, and leaves them so", async () => {
    const { page } = await request(MEETING)
    const text = readText(page)
    assert.ok(text.includes("|Bez zařazení|"))
    assert.ok(text.includes("Stačí jedna osoba, i bez zařazení."))
    assert.deepEqual(readChosen(page, "placement.helena-novotna"), ["unplaced"])

    const fields: [string, string][] = [
      ["type", "Setkání"],
      ["name", "Rodinný sraz"],
      ["date", "1972"],
      ["placement.helena-novotna", "related"],
      ["placement.vojtech-novotny", "unplaced"],
    ]
    const { text: saved } = await sendAndFollow(MEETING, fields)
    assert.match(saved, /\|Rodinný sraz\|zařazení neuvedeno\|/)
    const helena = readText((await request("/persons/helena-novotna")).page)
    assert.match(helena, /\|Rodinný sraz\|související\|/)
  })

  it("comes back with the answers beside the names and what is wrong", async () => {
    const removed: [string, string][] = [
      ["type", "Setkání"],
      ["date", "1972"],
      ["placement.helena-novotna", "removed"],
      ["placement.vojtech-novotny", "removed"],
    ]
    const nobody = await send(MEETING, removed)
    assert.equal(nobody.status, 400)
    assert.match(nobody.page, /Nech u události aspoň jednu osobu\./)
    assert.deepEqual(readChosen(nobody.page, "placement.helena-novotna"), [
      "removed",
    ])

    const twice = await send(MEETING, [
      ["type", "Narození"],
      ["date", "1972"],
      ["placement.helena-novotna", "unplaced"],
      ["placement.vojtech-novotny", "own"],
    ])
    assert.equal(twice.status, 400)
    assert.match(twice.page, /už má vlastní narození .*Související událost/)
  })

  it("corrects the description of an older event", async () => {
    const { page } = await request(FUNERAL)
    assert.match(page, /<textarea[^>]* name="description"[^>]*>Hrob 4\/112/)

    const { text } = await sendAndFollow(FUNERAL, [
      ["type", "Pohřeb"],
      ["date", "8. 11. 2019"],
      ["owners", "anna-novakova"],
      ["description", ""],
    ])
    assert.ok(!text.includes("Hrob 4/112"))
    assert.ok(!readText((await request(FUNERAL)).page).includes("|Popis|"))
  })

  it("keeps the list on the way back", async () => {
    const { location } = await sendAndFollow(
      `${WEDDING}?search=novot`,
      WEDDING_FIELDS
    )
    assert.equal(location, "/persons/josef-novotny?search=novot")
  })

  it("saves a form sent twice once", async () => {
    const key = readValue((await request(WEDDING)).page, "formKey")
    const fields: [string, string][] = [...WEDDING_FIELDS, ["formKey", key]]
    await sendAndFollow(WEDDING, [...fields, ["place", "Kolín"]])
    // Somebody has corrected it since, and the older form does not undo that.
    await sendAndFollow(WEDDING, [...WEDDING_FIELDS, ["place", "Čáslav"]])
    const { text } = await sendAndFollow(WEDDING, [
      ...fields,
      ["place", "Kolín"],
    ])
    assert.ok(text.includes("|Čáslav"))
  })

  it("says when the event or the person is not there", async () => {
    const event = await request("/persons/edit-event/josef-novotny/nic")
    assert.equal(event.status, 404)
    assert.match(event.page, /Událost neexistuje/)
    assert.match(
      event.page,
      /href="\/persons\/josef-novotny"[^>]*>.*?Zpět na stránku osoby/s
    )

    const person = await request("/persons/edit-event/nikdo/svatba-novotnych")
    assert.equal(person.status, 404)
    assert.match(person.page, /Osoba neexistuje/)

    const sent = await send(
      "/persons/edit-event/josef-novotny/nic",
      WEDDING_FIELDS
    )
    assert.equal(sent.status, 404)
  })

  it("drops whoever is not in the archive any more and keeps the rest", async () => {
    const { page, status } = await send(WEDDING, [
      ...WEDDING_FIELDS,
      ["owners", "nikdo"],
      ["place", "Kolín"],
    ])
    assert.equal(status, 400)
    assert.match(page, /Ve výběru byl někdo, kdo už v archivu není\./)
    assert.equal(readChosen(page, "owners").length, 2)
    assert.equal(readValue(page, "place"), "Kolín")
  })
})