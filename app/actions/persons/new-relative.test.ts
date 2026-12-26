import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE } from "../../fake/fake-archive.ts"
import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const PATH = "/persons/add-relationship/jiri-novak"
const FATHER = {
  role: "parent",
  relativeSource: "new",
  firstName: "František",
  lastName: "Novák",
  gender: "male",
  "birth.date": "1898",
  "death.date": "1961",
}

describe("adding a relationship to a new person", () => {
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
      .replaceAll("&quot;", '"')
      .replaceAll("\u00A0", " ")
    return { page, response }
  }

  const readMessage = (response: Response) =>
    decodeURIComponent(response.headers.get("Set-Cookie") ?? "").replaceAll(
      "\u00A0",
      " "
    )

  const readControl = (page: string, name: string) =>
    new RegExp(`<input(?=[^>]* name="${name}")[^>]*>`).exec(page)?.[0] ?? ""

  const isInArchive = async (name: string) =>
    (await request("/persons")).page.includes(name)

  it("saves the person and the relationship at once and says both", async () => {
    const { response } = await request(`${PATH}?search=novak`, FATHER)

    assert.equal(response.status, 303)
    assert.equal(
      response.headers.get("Location"),
      "/persons/jiri-novak?search=novak"
    )
    assert.match(
      readMessage(response),
      /Uloženo — nová osoba František Novák, otec osoby Jiří Novák"/
    )
    assert.ok(await isInArchive("František Novák"))
  })

  it("saves one person when the form is sent twice", async () => {
    const opened = await request(PATH)
    const [, formKey = ""] =
      /name="formKey" value="([^"]+)"/.exec(opened.page) ?? []
    const fields = { ...FATHER, formKey }
    const first = await request(PATH, fields)
    const second = await request(PATH, fields)

    assert.equal(first.response.status, 303)
    assert.equal(second.response.status, 303)
    const { page } = await request("/persons?search=františek+novák")
    const rows = page.match(/href="\/persons\/add-relationship\//g)
    assert.equal(rows?.length, 1)
  })

  it("returns what is wrong with the person beside their fields", async () => {
    const { page, response } = await request(PATH, {
      ...FATHER,
      lastName: "",
      "birth.date": "jaro",
      note: "Zkouška",
    })

    assert.equal(response.status, 400)
    assert.match(page, /<div>Vyplň příjmení, bez něj osobu nejde uložit\./)
    assert.match(page, /<div>Tohle datum nejde přečíst\./)
    assert.doesNotMatch(page, /<div>Vyber druhou osobu\./)
    assert.match(readControl(page, "relativeSource"), / checked/)
    assert.match(readControl(page, "firstName"), / value="František"/)
    assert.match(page, />Zkouška<\/textarea>/)
  })

  it("stores nobody until a warning is confirmed", async () => {
    const path = "/persons/add-relationship/anna-novakova"
    const fields = {
      ...FATHER,
      firstName: "Marie",
      lastName: "Malá",
      "birth.date": "1935",
      "death.date": "",
    }
    const { page, response } = await request(path, fields)

    assert.equal(response.status, 400)
    assert.match(page, /Rodič: Marie Malá, narození 1935/)
    assert.match(page, /Dítě: Anna Nováková, narození 14\. 3\. 1934/)
    assert.match(page, /Uložit jako nevlastního rodiče/)
    assert.equal(await isInArchive("Marie Malá"), false)

    const body = new URLSearchParams(fields)
    for (const [tag] of page.matchAll(
      /<input[^>]* name="confirmedWarning"[^>]*>/g
    )) {
      body.append("confirmedWarning", / value="(.*)"[ >]/.exec(tag)![1]!)
    }
    const confirmed = await app.fetch(
      new Request(new URL(path, ORIGIN), {
        body,
        headers: { Accept: "text/html", Origin: ORIGIN },
        method: "POST",
      })
    )
    assert.equal(confirmed.status, 303)
    assert.ok(await isInArchive("Marie Malá"))
  })

  it("saves them as a step-parent by the button of the warning", async () => {
    const { response } = await request(
      "/persons/add-relationship/anna-novakova",
      { ...FATHER, saveAsStep: "yes" }
    )

    assert.equal(response.status, 303)
    assert.match(
      readMessage(response),
      /nová osoba František Novák, nevlastní otec osoby Anna Nováková"/
    )
    assert.ok(await isInArchive("František Novák"))
  })

  it("turns to a namesake of who cannot be chosen, and saves nothing by it", async () => {
    const path = "/persons/add-relationship/josef-novotny"
    const fields = { role: "parent", relative: "eva-novakova", note: "Zkouška" }
    const circle = await request(path, fields)
    assert.match(circle.page, /Vyber jinou osobu, nebo přidej novou\./)
    assert.match(
      circle.page,
      />Přidat jinou osobu jménem Eva Nováková<\/button>/
    )
    assert.match(
      circle.page,
      /<button(?=[^>]* name="namesakeOf")(?=[^>]* formnovalidate)/i
    )

    const { page, response } = await request(path, {
      ...fields,
      relative: "",
      namesakeOf: "eva-novakova",
    })
    assert.equal(response.status, 200)
    assert.doesNotMatch(page, /Někdo by byl sám sobě předkem/)
    assert.match(readControl(page, "relativeSource"), / checked/)
    assert.match(readControl(page, "firstName"), / value="Eva"/)
    assert.match(readControl(page, "firstName"), / autofocus/)
    assert.match(readControl(page, "lastName"), / value="Nováková"/)
    assert.match(page, />Zkouška<\/textarea>/)
  })

  it("asks for a new person at once when the archive has nobody else", async () => {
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
    const path = "/persons/add-relationship/anna"
    const { page } = await request(path)
    assert.match(page, /V archivu není nikdo další\. Nová osoba se uloží/)
    assert.match(readControl(page, "relativeSource"), / type="hidden"/)
    assert.doesNotMatch(page, /name="relative"/)

    // The other one was deleted while the form was open.
    const refused = await request(path, { role: "parent", relative: "nobody" })
    assert.equal(refused.response.status, 400)
    assert.match(refused.page, /Vztah se neuložil\. Vybraná osoba už v archivu/)
    assert.match(refused.page, /V archivu není nikdo další/)

    const saved = await request(path, { ...FATHER, role: "child" })
    assert.match(readMessage(saved.response), /nová osoba František Novák, syn/)
  })
})