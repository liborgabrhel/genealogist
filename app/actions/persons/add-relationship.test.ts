import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE } from "../../fake/fake-archive.ts"
import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const PATH = "/persons/add-relationship/anna-novakova"

describe("adding a relationship", () => {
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
    const page = (await response.text())
      .replaceAll("&amp;", "&")
      .replaceAll("\u00A0", " ")
    return { page, response }
  }

  const readMessage = (response: Response) =>
    decodeURIComponent(response.headers.get("Set-Cookie") ?? "").replaceAll(
      "\u00A0",
      " "
    )

  const readChosen = (page: string) =>
    [
      ...page.matchAll(
        /<(?:input|option)(?=[^>]* (?:checked|selected))[^>]*>/g
      ),
    ].map(([tag]) => / value="([^"]*)"/.exec(tag)?.[1])

  it("opens with nothing chosen, over the list it came from", async () => {
    const view = "?search=novak&sort=birth"
    const { page, response } = await request(PATH + view)

    assert.equal(response.status, 200)
    assert.match(page, /Kým je druhá osoba pro osobu Anna Nováková\?/)
    assert.deepEqual(readChosen(page).filter(Boolean), [])
    assert.ok(page.includes(`action="${PATH}${view}"`))
    assert.ok(!page.includes("/persons/edit-person/terezie-novotna"))
    assert.ok(
      page.includes(`href="/persons/add-relationship/eva-novakova${view}"`)
    )
  })

  it("saves both sides and says what it saved, in the same list", async () => {
    const { response } = await request(`${PATH}?search=novak`, {
      role: "parent",
      relative: "vilem-kucera",
      note: "Zkouška",
    })

    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), "/persons?search=novak")
    assert.match(
      readMessage(response),
      /Uloženo — Vilém Kučera, otec osoby Anna Nováková"/
    )
    const { page } = await request("/persons/add-relationship/vilem-kucera")
    const omitted = /"child":\[([^\]]*)\]/.exec(page.replaceAll("&quot;", '"'))
    assert.ok(omitted?.[1]?.includes("anna-novakova"))
  })

  it("asks for what is missing and keeps the rest", async () => {
    const { page, response } = await request(PATH, {
      role: "partner",
      relative: "",
      note: "Zkouška",
    })

    assert.equal(response.status, 400)
    assert.match(page, /<div>Vyber, o jaký vztah jde\./)
    assert.match(page, /<div>Vyber druhou osobu\./)
    assert.ok(readChosen(page).includes("partner"))
    assert.match(page, />Zkouška<\/textarea>/)
  })

  it("refuses somebody who cannot be that, and lets go of them", async () => {
    for (const [role, relative, name, label] of [
      ["parent", "eva-novakova", "Eva Nováková", "Rodič"],
      ["child", "josef-novotny", "Josef Novotný", "Dítě"],
      ["sibling", "ludmila-novotna", "Ludmila Novotná", "Sourozenec"],
      ["partner", "jiri-novak", "Jiří Novák", "Partner"],
    ] as const) {
      const { page, response } = await request(PATH, {
        role,
        partnership: "ex-spouse",
        relative,
      })

      assert.equal(response.status, 400, role)
      assert.ok(
        page.includes(
          `Vztah se neuložil. S osobou ${name} nejde tento vztah přidat. Vyber jinou osobu, nebo změň volbu „${label}“ a vyber osobu znovu.`
        ),
        role
      )
      assert.ok(readChosen(page).includes(role))
      assert.ok(!readChosen(page).includes(relative))
    }
  })

  it("says when the other person is gone, or the person", async () => {
    const gone = await request(PATH, { role: "parent", relative: "nobody" })
    assert.equal(gone.response.status, 400)
    assert.match(
      gone.page,
      /Vztah se neuložil\. Vybraná osoba už v archivu není\./
    )
    assert.match(gone.page, /<div>Vyber druhou osobu\./)

    const path = "/persons/add-relationship/nobody"
    const fields = { role: "parent", relative: "petr-novak" }
    assert.equal((await request(path)).response.status, 404)
    assert.equal((await request(path, fields)).response.status, 404)
  })

  it("keeps the form when the database refuses it", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("locked")
    const { page, response } = await request(PATH, {
      role: "parent",
      relative: "vilem-kucera",
      note: "Zkouška",
    })

    assert.equal(response.status, 503)
    assert.match(page, /databázi používá jiný program.*Zkusit znovu/s)
    assert.ok(readChosen(page).includes("vilem-kucera"))
    assert.match(page, />Zkouška<\/textarea>/)
  })

  it("has no form for the only person in the archive", async () => {
    await app.close()
    app = await createFakeGenealogist(
      {
        ...EMPTY_ARCHIVE,
        persons: [
          { key: "anna", lastName: "Nováková", isAlive: false, parents: [] },
        ],
      },
      "test"
    )
    const { page } = await request("/persons/add-relationship/anna?search=nov")

    assert.match(page, /V archivu není nikdo další/)
    assert.ok(page.includes('href="/persons/add-person?search=nov"'))
    assert.doesNotMatch(page, /name="role"/)

    // The other one was deleted while the form was open.
    const refused = await request("/persons/add-relationship/anna", {
      role: "parent",
      relative: "nobody",
    })
    assert.equal(refused.response.status, 400)
    assert.match(refused.page, /Vztah se neuložil\. Vybraná osoba už v archivu/)
    assert.match(refused.page, /V archivu není nikdo další/)
  })
})