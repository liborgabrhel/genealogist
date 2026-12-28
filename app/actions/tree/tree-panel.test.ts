import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import {
  findLink,
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"

/** The panel is the last part of the page. */
const readPanel = (page: string) =>
  /<section[^>]* data-side-panel.*<\/section>/s.exec(page)![0]

/** Who is in the group and where each of them leads. */
function readGroup(panel: string, title: string): [string, string][] {
  const group = new RegExp(`<h4>${title}</h4><ul.*?</ul>`, "s").exec(panel)?.[0]
  return [...(group ?? "").matchAll(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/gs)].map(
    ([, href, content]) => [content!.replaceAll(/<[^>]*>/g, ""), href!]
  )
}

describe("the panel beside a tree", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages()
  })

  after(() => pages.close())

  const open = async (id: string) =>
    readPanel((await pages.get(`/tree/${id}`)).page)

  it("says who the anchor is", async () => {
    const panel = await open("anna-novakova")
    const text = readText(panel)

    const titleId = /aria-labelledby="([^"]+)"/.exec(panel)![1]!
    assert.match(panel, new RegExp(`<h2 id="${titleId}">Anna Nováková</h2>`))
    assert.match(text, /\|roz\.\|rodné příjmení\| ?Novotná\|/)
    assert.match(text, /\|Zemřelá · 85 let\|/)
    assert.match(text, /\|Narození\|14\. 3\. 1934 · Kutná Hora\|/)
    assert.match(text, /\|Úmrtí\|2\. 11\. 2019 · Praha\|/)
    assert.match(text, /\|Profese\|Učitelka\|/)
  })

  it("has no death of the living and no profession nobody wrote down", async () => {
    const text = readText(await open("petr-novak"))

    assert.match(text, /\|Žijící\|Narození\|/)
    assert.doesNotMatch(text, /Úmrtí|Profese/)
  })

  it("leads to the page of the person and to the dialogs over the tree", async () => {
    const panel = await open("anna-novakova")

    assert.equal(
      findLink(panel, "Stránka osoby Anna Nováková"),
      "/persons/anna-novakova"
    )
    assert.equal(
      findLink(panel, "Upravit osobu"),
      "/persons/edit-person/anna-novakova?from=tree"
    )
    assert.equal(
      findLink(panel, "Přidat vztah"),
      "/persons/add-relationship/anna-novakova?from=tree"
    )
    assert.equal(
      findLink(panel, "Upravit vztahy osoby Anna Nováková"),
      "/persons/relationships/anna-novakova"
    )
  })

  it("leads from every relative to their tree", async () => {
    const panel = await open("anna-novakova")

    assert.deepEqual(readGroup(panel, "Rodiče"), [
      ["Josef Novotný, rodokmen", "/tree/josef-novotny"],
      ["Marie Novotná, rodokmen", "/tree/marie-novotna"],
    ])
    assert.deepEqual(readGroup(panel, "Partneři"), [
      ["Jiří Novák, rodokmen", "/tree/jiri-novak"],
    ])
    assert.equal(readGroup(panel, "Děti").length, 2)
    // The tree draws three of them.
    assert.equal(readGroup(panel, "Sourozenci").length, 8)
    assert.doesNotMatch(panel, /Nevlastní/)
  })

  it("names the step-relatives, whom the tree does not draw", async () => {
    const panel = await open("zdenek-hajek")

    assert.ok(readGroup(panel, "Nevlastní rodiče").length > 0)
    assert.ok(
      readGroup(panel, "Nevlastní sourozenci").some(
        ([name]) => name === "Bohumil Malý, rodokmen"
      )
    )
    assert.match(readText(panel), /\|polorodý bratr ?·/)
  })

  it("tells somebody without a first name by their role", async () => {
    const panel = await open("maly")

    assert.match(readText(panel), /\|Malý\|otec osoby /)
    assert.equal(findLink(panel, "Stránka osoby Malý"), "/persons/maly")
    assert.equal(
      findLink(panel, "rodiče neuvedeni, přidat rodiče"),
      "/persons/add-relationship/maly?from=tree&role=parent"
    )
  })

  it("leads from what is missing to the form over the tree", async () => {
    const panel = await open("benes")
    const formHref = "/persons/edit-person/benes?from=tree"

    for (const name of [
      "křestní jméno neuvedeno, doplnit křestní jméno",
      "neuvedeno, doplnit narození",
      "místo neuvedeno, doplnit místo úmrtí",
    ]) {
      assert.equal(findLink(panel, name), formHref, name)
    }
    assert.match(readText(panel), /\|Zatím tu nejsou žádné vztahy\.\|/)
    assert.doesNotMatch(panel, /Upravit vztahy|<h4>/)
  })
})