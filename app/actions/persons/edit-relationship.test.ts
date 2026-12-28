import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  findLink,
  openPages,
  type OpenPages,
  readChosen,
  readDialog,
  readText,
} from "../../fake/open-pages.server.ts"

const VIEW = "?search=novot&sort=birth"

describe("changing a relationship", () => {
  let pages: OpenPages

  beforeEach(async () => {
    pages = await openPages()
  })

  afterEach(() => pages.close())

  /** The address of the form, from the overview of the person. */
  async function findForm(personId: string, relative: string, view = "") {
    const { page } = await pages.get(
      `/persons/relationships/${personId}${view}`
    )
    return findLink(page, `Upravit vztah: ${relative}`)!
  }

  const readConfirmations = (page: string) =>
    [...page.matchAll(/<input[^>]* name="confirmedWarning"[^>]*>/g)].map(
      ([tag]) => / value="(.*?)"(?: |\/?>)/.exec(tag)![1]!
    )

  it("opens with what the archive has, over the overview", async () => {
    const path = await findForm("helena-novotna", "Zdeněk Hájek, partner", VIEW)
    const { page, response } = await pages.get(path)
    assert.equal(response.status, 200)
    assert.match(page, /<h1[^>]*>Vztahy<\/h1>/)

    const dialog = readDialog(page)
    assert.match(dialog, /Kým je Zdeněk Hájek pro osobu Helena Novotná\?/)
    assert.deepEqual(readChosen(dialog), ["partner", "partner"])
    assert.match(dialog, />Žili spolu v Sedleci, svatbu neměli\.<\/textarea>/)
    assert.ok(dialog.includes(`action="${path}"`))
    assert.match(
      dialog,
      /data-dialog-close[^>]*href="\/persons\/relationships\/helena-novotna\?search=novot&sort=birth"/
    )
    // Who it is cannot be changed here.
    assert.doesNotMatch(dialog, /name="relative/)
    assert.match(dialog, /Druhou osobu tu vyměnit nejde\./)
  })

  it("makes a former partner of a partner, on both sides", async () => {
    const path = await findForm("anna-novakova", "Jiří Novák, manžel", VIEW)
    const { location, response } = await pages.post(path, {
      role: "partner",
      partnership: "ex-spouse",
      note: "Rozvod 1970.",
    })
    assert.equal(response.status, 303)
    assert.equal(location, `/persons/relationships/anna-novakova${VIEW}`)
    const overview = readText(await pages.follow(response))
    assert.match(
      overview,
      /Uloženo — Jiří Novák, bývalý manžel osoby Anna Nováková/
    )
    assert.match(overview, /\|Jiří Novák\|bývalý manžel ·/)

    const other = await pages.get("/persons/relationships/jiri-novak")
    assert.match(
      readText(other.page),
      /\|Anna Nováková\|bývalá manželka ·.*?\|Poznámka:\|Rozvod 1970\.\|/
    )
  })

  it("leads from a marriage without a wedding to the wedding", async () => {
    const path = await findForm("helena-novotna", "Zdeněk Hájek, partner", VIEW)
    const { response } = await pages.post(path, {
      role: "partner",
      partnership: "spouse",
    })
    assert.equal(response.status, 303)
    const overview = await pages.follow(response)
    assert.match(
      overview,
      /aria-label="Přidat sňatek: Zdeněk Hájek, Helena Novotná"/
    )
    assert.equal(
      findLink(overview, "Přidat sňatek"),
      `/persons/add-event/helena-novotna${VIEW}&type=marriage&with=zdenek-hajek`
    )
  })

  it("saves a note alone without asking again what was confirmed once", async () => {
    // Zdeněk has three parents, which would be asked about.
    const path = await findForm("zdenek-hajek", "Antonín Hájek, otec")
    const { response } = await pages.post(path, {
      role: "parent",
      note: "Podle matriky.",
    })
    assert.equal(response.status, 303)
    assert.match(await pages.follow(response), /Podle matriky\./)
  })

  it("says what cannot be chosen and why", async () => {
    const dialog = readDialog(
      (await pages.get(await findForm("zdenek-hajek", "Vilém Kučera, otec")))
        .page
    )
    const refused = [
      ...dialog.matchAll(/<input(?=[^>]* disabled)[^>]* value="([^"]*)"/g),
    ].map(([, value]) => value)
    assert.deepEqual(refused, ["step-parent"])
    assert.match(
      readText(dialog),
      /\|„Nevlastní rodič“: Tenhle vztah už v archivu je\. Druhou osobu/
    )
  })

  it("goes back to what the archive has when the change cannot be, and keeps the note", async () => {
    const path = await findForm("zdenek-hajek", "Vilém Kučera, otec")
    const { page, response } = await pages.post(path, {
      role: "step-parent",
      note: "Zkouška",
    })
    const dialog = readDialog(page)
    assert.equal(response.status, 400)
    assert.ok(
      readText(dialog).includes(
        "Změna se neuložila. Platí původní volba. Tenhle vztah už v archivu je: Vilém Kučera, nevlastní otec osoby Zdeněk Hájek."
      )
    )
    assert.deepEqual(readChosen(dialog), ["parent"])
    assert.match(dialog, />Zkouška<\/textarea>/)
  })

  it("shows the circle a change would close", async () => {
    const relative = "Vilém Kučera, nevlastní otec"
    const path = await findForm("zdenek-hajek", relative)
    assert.match(
      readText(readDialog((await pages.get(path)).page)),
      /„Rodič“: Tenhle vztah už v archivu je\. „Dítě“: Vilém Kučera je v archivu předkem osoby Zdeněk Hájek\./
    )

    const { page, response } = await pages.post(path, { role: "child" })
    const dialog = readDialog(page)
    const text = readText(dialog)
    assert.equal(response.status, 400)
    assert.ok(
      text.includes("Změna se neuložila. Někdo by byl sám sobě předkem.")
    )
    assert.ok(text.includes("nejdřív ho oprav v přehledu vztahů."))
    assert.ok(!text.includes("vybraná osoba"))
    assert.deepEqual(readChosen(dialog), ["step-parent"])
  })

  it("asks before it saves what is unlikely", async () => {
    const path = await findForm(
      "frantisek-novotny-ml",
      "Jana Novotná, nevlastní matka"
    )
    const fields = { role: "child", note: "Zkouška" }
    const { page, response } = await pages.post(path, fields)
    const dialog = readDialog(page)
    assert.equal(response.status, 400)
    assert.match(dialog, /Změna ještě není uložená\. Zkontroluj ji\./)
    assert.match(dialog, /Zkontroluj, kdo je čí rodič a jestli data sedí\./)
    assert.match(dialog, /Uložit i tak/)
    assert.deepEqual(readChosen(dialog), ["child"])

    const confirmed = await pages.post(path, {
      ...fields,
      confirmedWarning: readConfirmations(dialog),
    })
    assert.equal(confirmed.response.status, 303)
    assert.match(
      readText(await pages.follow(confirmed.response)),
      /Uloženo — Jana Novotná, dcera osoby František Novotný/
    )
  })

  it("asks for what is missing", async () => {
    const path = await findForm("anna-novakova", "Josef Novotný, otec")
    const { page, response } = await pages.post(path, { role: "partner" })
    assert.equal(response.status, 400)
    assert.match(page, /<div>Vyber, o jaký vztah jde\./)
  })

  it("keeps the form when the database refuses it", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const path = await findForm("anna-novakova", "Josef Novotný, otec")
    pages.trouble("locked")
    const { page, response } = await pages.post(path, {
      role: "step-parent",
      note: "Zkouška",
      confirmedWarning: "a key",
    })
    assert.equal(response.status, 503)
    const dialog = readDialog(page)
    assert.match(dialog, /databázi používá jiný program.*Zkusit znovu/s)
    assert.deepEqual(readChosen(dialog), ["step-parent"])
    assert.deepEqual(readConfirmations(dialog), ["a key"])
    assert.match(dialog, />Zkouška<\/textarea>/)
  })

  it("says when there is no such relationship any more", async () => {
    const path = "/persons/edit-relationship/nothing"
    for (const { page, response } of [
      await pages.get(path),
      await pages.post(path, { role: "parent" }),
    ]) {
      assert.equal(response.status, 404)
      assert.match(page, /Vztah neexistuje/)
      assert.equal(findLink(page, "Zpět na seznam osob"), "/persons")
    }
  })
})