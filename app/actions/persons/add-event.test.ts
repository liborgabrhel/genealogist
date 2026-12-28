import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const ANNA = "/persons/add-event/anna-novakova"

describe("adding an event", () => {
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

  const add = (path: string, fields: [string, string][]) =>
    request(path, { body: new URLSearchParams(fields), method: "POST" })

  /** Saves an event and opens the form it leads to. */
  async function addAndFollow(fields: [string, string][], path = ANNA) {
    const { cookie, location, page, status } = await add(path, fields)
    assert.equal(status, 303, page)
    const next = await request(location, { headers: { Cookie: cookie } })
    return { ...next, cookie, location }
  }

  const readValue = (page: string, name: string) => {
    const [input = ""] =
      new RegExp(`<input[^>]* name="${name}"[^>]*>`).exec(page) ?? []
    return / value="([^"]*)"/.exec(input)?.[1] ?? ""
  }

  /** The ids chosen in one of the two fields of persons. */
  const readChosen = (page: string, name: string) => {
    const [select = ""] =
      new RegExp(`<select[^>]* name="${name}"[^>]*>.*?</select>`, "s").exec(
        page
      ) ?? []
    return (select.match(/<option[^>]*>/g) ?? [])
      .filter((option) => / selected/.test(option))
      .map((option) => / value="([^"]*)"/.exec(option)?.[1])
  }

  const readStrip = (page: string) =>
    (
      / data-saved-strip="".*?<strong>(.*?)<\/div>/s.exec(page)?.[1] ?? ""
    ).replaceAll(/<[^>]+>/g, "|")

  it("opens from the timeline with the person chosen", async () => {
    const person = await request("/persons/anna-novakova")
    assert.match(
      person.page,
      /href="\/persons\/add-event\/anna-novakova"[^>]*>.*?Přidat událost<span[^>]*> k osobě Anna Nováková</s
    )

    const { page } = await request(ANNA)
    assert.deepEqual(readChosen(page, "owners"), ["anna-novakova"])
    assert.deepEqual(readChosen(page, "related"), [])
    assert.match(page, /<a[^>]*>Zrušit<\/a>/)
  })

  it("answers a person who is not there", async () => {
    assert.equal((await request("/persons/add-event/nikdo")).status, 404)
  })

  it("saves the event and opens the form for the next one", async () => {
    const { location, page } = await addAndFollow([
      ["type", " snatek"],
      ["date", "12. 5. 1957"],
      ["place", "Zkušební Lhota"],
      ["owners", "anna-novakova"],
      ["related", "bozena-novotna"],
      ["note", "Podle matriky"],
    ])

    assert.match(
      location,
      /^\/persons\/add-event\/anna-novakova\?after=[a-z0-9]{24}&kept=own$/
    )
    assert.equal(
      readStrip(page),
      "Uloženo — Sňatek: Anna Nováková||Vyplněné zůstaly typ, místo a osoba Anna Nováková.|"
    )
    // The app does not say it a second time over the page under the form.
    assert.doesNotMatch(page, / data-message=/)
    assert.equal(readValue(page, "type"), "Sňatek")
    assert.equal(readValue(page, "place"), "Zkušební Lhota")
    assert.equal(readValue(page, "date"), "")
    assert.doesNotMatch(page, /<textarea[^>]*>Podle matriky/)
    assert.deepEqual(readChosen(page, "owners"), ["anna-novakova"])
    assert.deepEqual(readChosen(page, "related"), [])
    assert.match(page, /<a[^>]*>Zavřít<\/a>/)

    // It is on the timeline of both.
    for (const id of ["anna-novakova", "bozena-novotna"]) {
      assert.match((await request(`/persons/${id}`)).page, /Zkušební Lhota/)
    }
  })

  it("keeps the person where they were, or nowhere", async () => {
    const related = await addAndFollow([
      ["type", "Křest"],
      ["name", "Křest Petra"],
      ["related", "anna-novakova"],
    ])
    assert.match(related.location, /&kept=related$/)
    assert.deepEqual(readChosen(related.page, "related"), ["anna-novakova"])
    assert.deepEqual(readChosen(related.page, "owners"), [])
    assert.equal(
      readStrip(related.page),
      "Uloženo — Křest Petra||Vyplněné zůstaly typ a osoba Anna Nováková.|"
    )

    const other = await addAndFollow([
      ["type", "Křest"],
      ["related", "bozena-novotna"],
    ])
    assert.match(other.location, /\?after=[a-z0-9]{24}$/)
    assert.deepEqual(readChosen(other.page, "owners"), [])
    assert.equal(
      readStrip(other.page),
      "Uloženo — Křest||Vyplněný zůstal jen typ.|"
    )
  })

  it("leads from the wedding of two to their marriage", async () => {
    const path = "/persons/add-event/eva-novakova?search=novak"
    const wed = (...owners: string[]) =>
      addAndFollow(
        [
          ["type", "snatek"],
          ...owners.map((owner): [string, string] => ["owners", owner]),
        ],
        path
      )
    const { page } = await wed("eva-novakova", "karel-hajek")

    assert.match(
      readStrip(page),
      /\|V archivu spolu zatím nemají zapsané manželství\..*Přidat manželství/
    )
    const [, label, href = ""] =
      /<a aria-label="([^"]*)"[^>]* href="([^"]*)"[^>]*>Přidat manželství</.exec(
        page
      ) ?? []
    assert.equal(label, "Přidat manželství: Eva Nováková, Karel Hájek")
    assert.equal(
      href.replaceAll("&amp;", "&"),
      "/persons/add-relationship/eva-novakova?search=novak&role=partner&partnership=spouse&with=karel-hajek"
    )

    // Nobody but two can marry, partners of any kind are ones already, and only a wedding makes them.
    for (const owners of [
      ["karel-hajek"],
      ["karel-hajek", "eva-novakova", "josef-z-prahy"],
      ["anna-novakova", "jiri-novak"],
    ]) {
      const next = await wed(...owners)
      assert.doesNotMatch(next.page, /Přidat manželství/, owners.join())
    }
    const christening = await addAndFollow([
      ["type", "Křest"],
      ["owners", "eva-novakova"],
      ["owners", "karel-hajek"],
    ])
    assert.doesNotMatch(christening.page, /Přidat manželství/)

    // From the page of a witness it starts at the first of the two.
    const witnessed = await addAndFollow([
      ["type", "Sňatek"],
      ["owners", "eva-novakova"],
      ["owners", "karel-hajek"],
      ["related", "anna-novakova"],
    ])
    assert.match(
      witnessed.page,
      /href="\/persons\/add-relationship\/karel-hajek\?[^"]*with=eva-novakova"/
    )
  })

  it("does not offer a marriage to former partners", async () => {
    const saved = await add("/persons/add-relationship/eva-novakova", [
      ["role", "partner"],
      ["partnership", "ex-spouse"],
      ["relative", "karel-hajek"],
    ])
    assert.equal(saved.status, 303)

    const { page } = await addAndFollow([
      ["type", "Sňatek"],
      ["owners", "eva-novakova"],
      ["owners", "karel-hajek"],
    ])
    assert.match(readStrip(page), /^Uloženo — Sňatek/)
    assert.doesNotMatch(page, /Přidat manželství/)
  })

  it("opens with the type and the other person its address names", async () => {
    const read = async (search: string) => {
      const { page } = await request(ANNA + search)
      assert.match(page, /"isUnsaved":false/)
      return [readValue(page, "type"), ...readChosen(page, "owners").sort()]
    }

    assert.deepEqual(await read("?type=marriage&with=karel-hajek"), [
      "Sňatek",
      "anna-novakova",
      "karel-hajek",
    ])
    for (const search of [
      "?type=neighbour&with=nikdo",
      "?with=anna-novakova",
    ]) {
      assert.deepEqual(await read(search), ["", "anna-novakova"])
    }

    // An error keeps the address, and a save leaves only what stays.
    const path = `${ANNA}?type=marriage&with=karel-hajek`
    const refused = await add(path, [["type", ""]])
    assert.match(
      refused.page,
      /action="[^"]*\?type=marriage&(?:amp;)?with=karel-hajek"/
    )
    const { location } = await addAndFollow(
      [
        ["type", "Sňatek"],
        ["owners", "anna-novakova"],
      ],
      path
    )
    assert.match(location, /\?after=[a-z0-9]{24}&kept=own$/)
  })

  it("leaves the form empty once the event it follows is gone", async () => {
    const { page, status } = await request(`${ANNA}?after=missing&kept=own`)

    assert.equal(status, 200)
    assert.equal(readValue(page, "type"), "")
    assert.deepEqual(readChosen(page, "owners"), ["anna-novakova"])
  })

  it("leads an older address of the form to the one after the save", async () => {
    const saved = await add(ANNA, [
      ["type", "Křest"],
      ["owners", "anna-novakova"],
    ])

    const headers = { Cookie: saved.cookie }
    const redrawn = await request(ANNA, { headers })
    assert.equal(redrawn.status, 303)
    assert.equal(redrawn.location, saved.location)
    // The message is still there for the page it leads to.
    assert.equal(redrawn.cookie, "")
    // Another page tells it too, but not what stays in a form it does not have.
    const elsewhere = await request("/persons", { headers })
    assert.match(elsewhere.page, /data-message=.*?Uloženo — Křest/s)
    assert.doesNotMatch(elsewhere.page, /Vyplněn/)
  })

  it("says what was saved also when the person of the page is gone", async () => {
    const { status } = await request("/persons/delete-person/anna-novakova", {
      method: "POST",
    })
    assert.equal(status, 303)
    const next = await addAndFollow([
      ["type", "Křest"],
      ["owners", "josef-novotny"],
    ])

    assert.equal(next.status, 404)
    assert.match(next.page, /data-message=.*?Uloženo — Křest: Josef Novotný/s)
  })

  it("offers the types there are, with those written since", async () => {
    const readTypes = async () => {
      const { page } = await request(ANNA)
      const [, list = ""] = /<datalist[^>]*>(.*?)<\/datalist>/s.exec(page) ?? []
      return [...list.matchAll(/value="([^"]*)"/g)].map(([, name]) => name)
    }
    const before = await readTypes()
    assert.ok(before.includes("Narození") && !before.includes("Biřmování"))

    for (const type of ["Biřmování", " birmovani"]) {
      await addAndFollow([
        ["type", type],
        ["owners", "anna-novakova"],
      ])
    }
    assert.equal((await readTypes()).length, before.length + 1)
  })

  it("asks for a type and for one person, and saves nothing", async () => {
    const { page, status } = await add(ANNA, [
      ["type", " "],
      ["date", "31. 2. 1950"],
      ["place", "Zkušební Lhota"],
    ])

    assert.equal(status, 400)
    assert.match(page, /<div>Vyplň typ události\.<\/div>/)
    assert.match(
      page,
      /<div>Vyber aspoň jednu osobu v kterémkoli z obou polí\.<\/div>/
    )
    assert.match(page, /<div>Den 31\.\s2\.\s1950 neexistuje\./)
    assert.equal(readValue(page, "place"), "Zkušební Lhota")
    assert.doesNotMatch(
      (await request("/persons/anna-novakova")).page,
      /Zkušební Lhota/
    )
  })

  it("takes a span but for a birth and a death", async () => {
    const send = (type: string) =>
      add(ANNA, [
        ["type", type],
        ["date", "1940–1948"],
        ["related", "anna-novakova"],
      ])

    assert.equal((await send("Zaměstnání")).status, 303)
    const refused = await send("umrti")
    assert.equal(refused.status, 400)
    assert.match(refused.page, /<div>Rozmezí se tu nedá uložit\./)
  })

  it("drops whoever is not in the archive any more and keeps the rest", async () => {
    const { page, status } = await add(ANNA, [
      ["type", "Křest"],
      ["owners", "anna-novakova"],
      ["owners", "nikdo"],
    ])

    assert.equal(status, 400)
    assert.match(page, /Ve výběru byl někdo, kdo už v archivu není\./)
    assert.deepEqual(readChosen(page, "owners"), ["anna-novakova"])
  })

  it("saves a form sent twice once, and the next one with the same values", async () => {
    const fields: [string, string][] = [
      ["type", "Křest"],
      ["place", "Zkušební Lhota"],
      ["owners", "anna-novakova"],
    ]
    const readKey = (page: string): [string, string] => [
      "formKey",
      readValue(page, "formKey"),
    ]
    const count = async () =>
      (await request("/persons/anna-novakova")).page.match(/Zkušební Lhota/g)
        ?.length
    const first = await request(ANNA)
    const next = await addAndFollow([...fields, readKey(first.page)])
    const again = await add(ANNA, [...fields, readKey(first.page)])
    assert.equal(again.location, next.location)
    assert.equal(await count(), 1)

    await addAndFollow([...fields, readKey(next.page)], next.location)
    assert.equal(await count(), 2)
  })
})