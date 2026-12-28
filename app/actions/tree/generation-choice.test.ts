import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import {
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"

/** The numbers under the name, with the address of each and whether it is the chosen one. */
const readChoice = (page: string, name: string) => {
  const group = new RegExp(`<div[^>]* aria-label="${name}".*?</div>`, "s").exec(
    page
  )![0]
  return [...group.matchAll(/<a .*?<\/a>/gs)].map(([link]) => [
    /aria-label="([^"]+)"/.exec(link)![1],
    /href="([^"]+)"/.exec(link)![1]!.replaceAll("&amp;", "&"),
    link.includes('aria-current="true"'),
  ])
}

describe("the choice of generations", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages()
  })

  after(() => pages.close())

  const open = async (query = "") =>
    (await pages.get(`/tree/anna-novakova${query}`)).page

  it("leads to every range, and to the default without a word of it", async () => {
    const page = await open()
    const tree = "/tree/anna-novakova"

    assert.deepEqual(readChoice(page, "Předci"), [
      ["Předci, nejvýš 1 generace", `${tree}?ancestors=1`, false],
      ["Předci, nejvýš 2 generace", tree, true],
      ["Předci, nejvýš 3 generace", `${tree}?ancestors=3`, false],
      ["Předci, nejvýš 4 generace", `${tree}?ancestors=4`, false],
    ])
    assert.deepEqual(readChoice(page, "Potomci"), [
      ["Potomci, nejvýš 1 generace", tree, true],
      ["Potomci, nejvýš 2 generace", `${tree}?descendants=2`, false],
      ["Potomci, nejvýš 3 generace", `${tree}?descendants=3`, false],
    ])
  })

  it("keeps the other side", async () => {
    const choice = readChoice(await open("?descendants=3"), "Předci")

    assert.equal(choice[3]![1], "/tree/anna-novakova?ancestors=4&descendants=3")
  })

  it("says how many of the archive are in the tree", async () => {
    const count = async (query?: string) =>
      /V rodokmenu (\d+ z \d+ osob) v archivu/.exec(
        readText(await open(query))
      )![1]!
    const [first, further] = [await count(), await count("?ancestors=4")]

    assert.match(first, /^12 z /)
    assert.ok(Number.parseInt(further) > 12, further)
  })

  it("has the relation in the title of whoever is not next to the anchor", async () => {
    const titles = [...(await open()).matchAll(/ title="([^"]+)"/g)].map(
      ([, title]) => title!
    )

    assert.ok(
      titles.some((title) =>
        title.startsWith("Antonín Novotný, otec osoby Josef Novotný, ")
      )
    )
    assert.ok(titles.some((title) => title.startsWith("Josef Novotný, 1902")))
  })
})