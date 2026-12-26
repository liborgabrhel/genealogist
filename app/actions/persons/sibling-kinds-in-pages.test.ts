import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  findLink,
  openPages,
  type OpenPages,
  readDialog,
  readText,
} from "../../fake/open-pages.server.ts"

describe("half-siblings and stepsiblings in the dialogs", () => {
  let pages: OpenPages

  beforeEach(async () => {
    pages = await openPages()
  })

  afterEach(() => pages.close())

  const add = (personId: string, fields: Record<string, string>) =>
    pages.post(`/persons/add-relationship/${personId}`, fields)

  /** A link of the row in the overview of the person. */
  async function findRowLink(personId: string, name: string) {
    const { page } = await pages.get(`/persons/relationships/${personId}`)
    return findLink(page, name)
  }

  async function ask(personId: string, relative: string) {
    const path = await findRowLink(personId, `Smazat vztah: ${relative}`)
    const { page } = await pages.get(path!)
    return { path: path!, text: readText(readDialog(page)) }
  }

  it("refuse to write a stepsibling as a sibling, and show where they are", async () => {
    const { page, response } = await add("zdenek-hajek", {
      relative: "bohumil-maly",
      role: "sibling",
    })
    assert.equal(response.status, 400)
    const dialog = readDialog(page)
    assert.match(
      readText(dialog),
      /Podle rodičů je Bohumil Malý nevlastní bratr osoby Zdeněk Hájek\. Pokud mají společného rodiče, doplň chybějící vztah k němu\./
    )
    assert.equal(
      findLink(dialog, "Upravit vztahy osoby Zdeněk Hájek"),
      "/persons/relationships/zdenek-hajek"
    )
  })

  it("say what to write down instead, only beside a sibling", async () => {
    const { page } = await pages.get("/persons/add-relationship/zdenek-hajek")
    const advice = /<details[^>]*>.*?<\/details>/s.exec(readDialog(page))![0]
    assert.match(advice, /^<details(?![^>]* open)/)
    const text = readText(advice)
    assert.match(text, /^\|Je to nevlastní sourozenec\?\|/)
    assert.match(text, /nepoužívej volbu „Sourozenec“/)

    const written = await pages.get(
      (await findRowLink(
        "pavel-maly",
        "Upravit vztah: František Novotný, bratr"
      ))!
    )
    assert.match(
      readText(readDialog(written.page)),
      /\|Je rodič osoby František Novotný nevlastním rodičem osoby Pavel Malý\?.*smaž v přehledu zapsaný vztah „Sourozenec“\. Smaže se i jeho poznámka\.\|/
    )
    const parent = await pages.get(
      (await findRowLink("pavel-maly", "Upravit vztah: Jana Novotná, matka"))!
    )
    assert.ok(!readText(readDialog(parent.page)).includes("smaž v přehledu"))
  })

  it("say whom a new step-parent made a stepsibling", async () => {
    const { response } = await add("eva-novakova", {
      relative: "jana-novotna",
      role: "step-parent",
    })
    assert.equal(response.status, 303)
    assert.match(
      await pages.follow(response),
      /Archiv odvodil pro osobu Eva Nováková nevlastního sourozence: Pavel Malý\. Rodič jedné osoby je nevlastním rodičem druhé\./
    )
  })

  it("ask to settle a written sibling whom the parents make a stepsibling", async () => {
    // Without the step-mother nothing speaks against what is written down.
    const { path } = await ask(
      "frantisek-novotny-ml",
      "Jana Novotná, nevlastní matka"
    )
    const { page: question } = await pages.get(path)
    await pages.post(path, {
      version: /name="version" value="([^"]+)"/.exec(question)![1]!,
    })
    const before = await pages.get("/persons/relationships/pavel-maly")
    assert.ok(!before.page.includes("podle rodičů nevlastní"))

    const { response } = await add("frantisek-novotny-ml", {
      relative: "jana-novotna",
      role: "step-parent",
    })
    const page = await pages.follow(response)
    assert.match(
      page,
      /U osoby František Novotný je zapsaný sourozenec: Pavel Malý\. Podle rodičů je ale nevlastní\. Zkontroluj, co platí\./
    )
    assert.ok(findLink(page, "Upravit vztahy"))
  })

  it("say before a deletion who is lost and who becomes another kind", async () => {
    const mother = await ask("jarmila-kucerova", "Růžena Hájková, matka")
    assert.match(
      mother.text,
      /V přehledu vztahů osoby Jarmila Kučerová:\|.*označení se změní na „(?:polorodý )?bratr“: ?\|/
    )
    const stepMother = await ask("zdenek-hajek", "Josefa Malá, nevlastní matka")
    assert.match(
      stepMother.text,
      /mezi sourozenci už nebudou 2 osoby: ?\|.*Libuše Malá, Bohumil Malý/
    )
    assert.match(stepMother.text, /Nikdo z archivu nezmizí\./)
  })

  it("say that a sibling written by mistake stays as a stepsibling", async () => {
    const { text } = await ask("pavel-maly", "František Novotný, bratr")
    assert.match(text, /\|bratr osoby Pavel Malý\|/)
    assert.match(text, /Archiv je pak ukáže jako nevlastní sourozence\./)
  })

  it("say that a half-sibling who is written down stays one by the parents", async () => {
    const { page } = await pages.get("/persons/relationships/oldrich-kucera")
    assert.match(
      readText(page),
      /\|Jarmila Kučerová\|také podle rodičů\|polorodá sestra ·/
    )
    const { text } = await ask(
      "oldrich-kucera",
      "Jarmila Kučerová, polorodá sestra"
    )
    // The question is about what is written down.
    assert.match(text, /\|sestra osoby Oldřich Kučera\|/)
    assert.match(
      text,
      /Podle rodičů je archiv dál ukáže jako polorodé sourozence\./
    )
  })
})