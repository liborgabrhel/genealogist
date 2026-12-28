import * as assert from "remix/assert"
import { describe, it, type TestContext } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakePerson,
} from "../../fake/fake-archive.ts"
import { findLink, openPages, readText } from "../../fake/open-pages.server.ts"

const VIEW = "?search=novot&sort=birth"

const JANA: FakePerson = {
  key: "jana",
  firstName: "Jana",
  gender: "female",
  isAlive: true,
  lastName: "Zkušební",
  parents: [],
}

async function readPage(
  testContext: TestContext,
  path: string,
  archive?: FakeArchive
) {
  const pages = await openPages(archive)
  testContext.after(() => pages.close())
  const { page, response } = await pages.get(`/persons/relationships/${path}`)
  assert.equal(response.status, 200)
  return page.slice(page.indexOf("<main"))
}

describe("the overview of a person's relationships", () => {
  it("has what is written down apart from what comes from the parents", async (testContext) => {
    const page = await readPage(testContext, "anna-novakova")
    const text = readText(page)
    assert.match(text, /\|Vztahy\|osoby\|Anna Nováková\|· ?\|1934–2019\|/)
    assert.match(text, /\|5 zapsaných vztahů · Podle rodičů: 8 sourozenců\|/)

    const groups = ["Rodiče", "Partneři", "Děti", "Sourozenci"]
    const places = groups.map((title) => text.indexOf(`|${title}|`))
    assert.ok(places.every((place) => place > 0))
    assert.deepEqual(
      places,
      places.toSorted((one, other) => one - other)
    )
    assert.ok(!text.includes("|Nevlastní rodiče|"))

    const siblings = text.slice(places.at(-1))
    assert.match(siblings, /^\|Sourozenci\|Podle rodičů\|Tihle sourozenci/)
    assert.match(siblings, /\|Vojtěch Novotný\|bratr ·.*?\|oba rodiče společní/)
    assert.ok(!siblings.includes("|Upravit|"))
  })

  it("leads to the person, to changing the relationship and to deleting it, and keeps the list", async (testContext) => {
    const page = await readPage(testContext, `anna-novakova${VIEW}`)
    assert.equal(findLink(page, "Osoby"), `/persons${VIEW}`)
    assert.equal(
      findLink(page, "Josef Novotný"),
      `/persons/josef-novotny${VIEW}`
    )
    assert.match(
      findLink(page, "Upravit vztah: Josef Novotný, otec")!,
      /^\/persons\/edit-relationship\/\w+\?search=novot&sort=birth$/
    )
    assert.match(
      findLink(page, "Smazat vztah: Josef Novotný, otec")!,
      /^\/persons\/delete-relationship\/\w+\?search=novot&sort=birth$/
    )
    assert.equal(
      findLink(page, "Přidat vztah"),
      `/persons/add-relationship/anna-novakova${VIEW}&from=relationships`
    )
  })

  it("has the whole note, and says what else the same person is", async (testContext) => {
    const text = readText(await readPage(testContext, "zdenek-hajek"))
    assert.match(text, /\|Vilém Kučera\|otec ·.*?\|také nevlastní otec\|/)
    assert.match(text, /\|Vilém Kučera\|nevlastní otec ·.*?\|také otec\|/)
    assert.match(text, /\|Poznámka:\|Adopce podle .* chodil do školy\.\|/s)
    // A third parent is known, so nobody is missing.
    assert.ok(!text.includes("další rodič neuveden"))
  })

  it("offers a written sibling for deletion once a parent is shared", async (testContext) => {
    const text = readText(await readPage(testContext, "alois-maly"))
    assert.match(
      text,
      /\|František Malý\|také podle rodičů\|bratr ·.*?\|společný rodič: Anna Malá, další rodič neuveden\|/
    )
    assert.match(text, /Když vztah smažeš, smaže se i jeho poznámka\./)

    const other = readText(await readPage(testContext, "novotny"))
    assert.match(other, /\|Antonín Novotný\|bratr ·/)
    assert.ok(!other.includes("také podle rodičů"))
  })

  it("tells the kinds of siblings apart, and by whom somebody is one", async (testContext) => {
    const page = await readPage(testContext, "zdenek-hajek")
    const text = readText(page)
    assert.match(
      text,
      /\|6 zapsaných vztahů · Podle rodičů: 1 sourozenec, 1 polorodý a 2 nevlastní\|/
    )
    const siblings = text.indexOf("|Sourozenci|")
    const stepParents = text.indexOf("|Nevlastní rodiče|")
    const stepSiblings = text.indexOf("|Nevlastní sourozenci|")
    assert.ok(siblings < stepParents && stepParents < stepSiblings)

    const shared = text.slice(siblings, stepParents)
    assert.match(
      shared,
      /\|Oldřich Kučera\|polorodý bratr ·.*?\|společný rodič: Vilém Kučera, další rodiče se liší\|/
    )
    assert.match(
      shared,
      /\|Jarmila Kučerová\|sestra ·.*?\|společní rodiče: Vilém Kučera, Růžena Hájková\|/
    )
    assert.ok(!shared.includes("Libuše"))

    const joined = text.slice(stepSiblings)
    assert.match(
      joined,
      /\|Bohumil Malý\|nevlastní bratr ·.*?\|Josefa Malá, matka osoby Bohumil Malý a nevlastní matka osoby Zdeněk Hájek\|/
    )
    assert.ok(!joined.includes("|Upravit|"))
    // Where their relationship can be corrected.
    assert.equal(
      findLink(page, "Upravit vztahy osoby Josefa Malá"),
      "/persons/relationships/josefa-mala"
    )
  })

  it("asks to settle a written sibling who is a stepsibling by the parents", async (testContext) => {
    for (const [id, other] of [
      ["frantisek-novotny-ml", "Pavel Malý"],
      ["pavel-maly", "František Novotný"],
    ] as const) {
      const page = await readPage(testContext, id)
      const text = readText(page)
      assert.match(
        text,
        new RegExp(`\\|${other}\\|podle rodičů nevlastní\\|bratr ·`)
      )
      assert.match(text, /Zkontroluj, co platí\./)
      assert.match(
        text,
        /smaž zapsaný vztah „Sourozenec“\. Smaže se i jeho poznámka\./
      )
      assert.ok(findLink(page, `Smazat vztah: ${other}, bratr`))
      // They are here once, as what is written down.
      assert.ok(!text.includes("|Nevlastní sourozenci|"))
    }
  })

  it("asks for the parents as soon as anybody is known", async (testContext) => {
    const page = await readPage(testContext, "jiri-novak")
    assert.equal(
      findLink(page, "rodiče neuvedeni, přidat rodiče"),
      "/persons/add-relationship/jiri-novak?from=relationships&role=parent"
    )
    assert.match(readText(page), /\|3 zapsané vztahy\|/)
  })

  it("says so when there is nobody, and who it is without a first name", async (testContext) => {
    const text = readText(
      await readPage(testContext, "jana", {
        ...EMPTY_ARCHIVE,
        persons: [{ ...JANA, firstName: undefined }],
      })
    )
    assert.match(text, /\|Zkušební\|\(křestní jméno neuvedeno\)/)
    assert.match(
      text,
      /\|Zatím tu nejsou žádné vztahy\|Začni třeba rodičem nebo partnerem\.\|Přidat vztah\|/
    )
    assert.equal(text.split("|Přidat vztah|").length, 2)
    assert.ok(!text.includes("|Rodiče|"))
  })

  it("does not exist for somebody who is not in the archive", async (testContext) => {
    const pages = await openPages()
    testContext.after(() => pages.close())
    const { page, response } = await pages.get("/persons/relationships/nobody")
    assert.equal(response.status, 404)
    assert.match(page, /Osoba neexistuje/)
  })
})