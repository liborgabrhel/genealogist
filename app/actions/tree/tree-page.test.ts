import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import {
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"
import { TANGLED_FAMILY } from "../../fake/tangled-family.ts"

/** The list with the name, as a screen reader finds it. */
function readList(page: string, name: string): string | undefined {
  const [, titleId] =
    new RegExp(`<h2 id="([^"]+)"[^>]*>${name}</h2>`).exec(page) ?? []
  const label =
    titleId === undefined
      ? `aria-label="${name}"`
      : `aria-labelledby="${titleId}"`
  return new RegExp(`<ul[^>]* ${label}.*?</ul>`, "s").exec(page)?.[0]
}

/** What a screen reader hears of each item, with the address it leads to. */
const readItems = (list: string | undefined) =>
  [...(list ?? "").matchAll(/<li.*?<\/li>/gs)].map(([item]) => [
    readText(item).split("|").findLast(Boolean),
    /href="([^"]+)"/.exec(item)?.[1],
  ])

const readAnchor = (page: string) =>
  /<a [^>]*data-is-anchor.*?<\/a>/s.exec(page)![0]

describe("the page of a tree", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages()
  })

  after(() => pages.close())

  const open = async (id: string) => (await pages.get(`/tree/${id}`)).page

  it("says whose it is and leads to them", async () => {
    const page = await open("anna-novakova")

    assert.match(
      page,
      /<title>Genealogist \| Rodokmen osoby Anna Nováková<\/title>/
    )
    assert.match(
      readText(page),
      /\|Rodokmen\|osoby\|Anna Nováková\| ?· ?\|1934–2019\|/
    )
    assert.match(page, /<a href="\/persons\/anna-novakova"/)
  })

  it("lists every generation from the top", async () => {
    const page = await open("anna-novakova")

    assert.deepEqual(readItems(readList(page, "Prarodiče")), [
      [
        "Antonín Novotný, otec osoby Josef Novotný, narození 1866, úmrtí 1938, muž",
        "/tree/antonin-novotny",
      ],
      [
        "Terezie Novotná, matka osoby Josef Novotný, narození 1872, úmrtí 1949, žena",
        "/tree/terezie-novotna",
      ],
      [
        "Václav Dvořák, otec osoby Marie Novotná, narození okolo 1868, úmrtí 1931, muž, v archivu má aspoň jednoho rodiče",
        "/tree/vaclav-dvorak",
      ],
      [
        "Přidat dalšího rodiče k osobě Marie Novotná",
        "/persons/add-relationship/marie-novotna?from=tree&tree=anna-novakova&role=parent",
      ],
    ])
    assert.equal(
      readItems(readList(page, "Rodiče"))[0]![0],
      "Josef Novotný, otec, narození 1902, úmrtí 1978, muž"
    )
    assert.deepEqual(readItems(readList(page, "Partneři")), [
      [
        "Jiří Novák, manžel, narození 1930, úmrtí 2011, muž",
        "/tree/jiri-novak",
      ],
    ])
    assert.equal(
      readItems(readList(page, "Děti"))[0]![0],
      "Petr Novák, syn, žijící, narození 1959, muž"
    )
    const order = ["Prarodiče", "Rodiče", "Sourozenci", "Partneři", "Děti"].map(
      (name) => page.indexOf(readList(page, name)!)
    )
    assert.deepEqual(
      order,
      order.toSorted((first, second) => first - second)
    )
  })

  it("says in words who is a former partner", async () => {
    const listPartners = async (id: string) =>
      readItems(readList(await open(id), "Partneři"))
        .map(([sentence]) => sentence!.split(", "))
        .map(([name, kinship]) => `${name}, ${kinship}`)

    assert.deepEqual(await listPartners("ruzena-hajkova"), [
      "Vilém Kučera, manžel",
      "Antonín Hájek, bývalý manžel",
    ])
    assert.deepEqual(await listPartners("eva-novakova"), [
      "Horák, dříve v partnerském vztahu",
    ])
  })

  it("has three siblings and the number of the others", async () => {
    const page = await open("anna-novakova")
    const siblings = readItems(readList(page, "Sourozenci"))

    assert.equal(siblings.length, 4)
    assert.equal(
      siblings[1]![0],
      "Vojtěch Novotný, bratr, narození 1924, úmrtí 1998, muž"
    )
    assert.equal(siblings[0]![0], "Kromě tří zobrazených ještě 5 sourozenců")
    assert.match(readText(page), /\|\+\|?5 sourozenců\|/)
  })

  it("leads from the anchor to the page of the person", async () => {
    const anchor = readAnchor(await open("anna-novakova"))

    assert.match(anchor, /href="\/persons\/anna-novakova"/)
    assert.match(anchor, /aria-current="true"/)
    assert.match(
      readText(anchor),
      /\|Anna Nováková, stránka osoby, narození 1934, úmrtí 2019, žena\|/
    )
  })

  it("does not mix a stepsibling into the siblings", async () => {
    const siblings = readList(await open("zdenek-hajek"), "Sourozenci")!

    assert.match(readText(siblings), /polorodý bratr/)
    assert.doesNotMatch(readText(siblings), /nevlastní|Bohumil Malý/)
  })

  it("says that nobody else is in it, whatever the archive has", async () => {
    const page = await open("b-dvorak")

    assert.match(readText(page), /\|V tomhle rodokmenu není nikdo další\.\|/)
    assert.equal(readList(page, "Prarodiče"), undefined)
    assert.equal(readList(page, "Děti"), undefined)
  })

  it("has two places to add a parent to somebody without any", async () => {
    const places = readList(await open("b-dvorak"), "Rodiče")
    const formHref = "/persons/add-relationship/b-dvorak?from=tree&role=parent"

    assert.deepEqual(readItems(places), [
      ["Přidat rodiče k osobě B. Dvořák, první ze dvou odkazů", formHref],
      ["Přidat rodiče k osobě B. Dvořák, druhý ze dvou odkazů", formHref],
    ])
    assert.doesNotMatch(places!, /<li[^>]* aria-hidden/)
  })

  it("tells somebody without a first name by their role beside the title", async () => {
    const page = await open("maly")

    assert.match(page, /<title>[^<]*Rodokmen osoby Malý \(otec osoby /)
    assert.match(readText(page), /\|osoby\|Malý\| ?\(otec osoby /)
    assert.doesNotMatch(readText(readAnchor(page)), /otec osoby/)
  })

  it("gives the focus to the anchor only on the way from another tree", async () => {
    const openFrom = async (referer: string) => {
      const { page } = await pages.get("/tree/anna-novakova", {
        Referer: `http://localhost${referer}`,
      })
      return readAnchor(page)
    }

    assert.match(await openFrom("/tree/petr-novak"), /<a [^>]*autofocus/)
    assert.doesNotMatch(await openFrom("/persons/petr-novak"), /autofocus/)
    assert.doesNotMatch(await openFrom("/tree"), /autofocus/)
  })
})

describe("the tree of a tangled family", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages(TANGLED_FAMILY)
  })

  after(() => pages.close())

  it("opens for everybody in it", async () => {
    for (const { key } of TANGLED_FAMILY.persons) {
      const { response } = await pages.get(`/tree/${key}`)
      assert.equal(response.status, 200, key)
    }
  })

  it("shows a grandfather who is a child of the anchor in every place", async () => {
    const { page } = await pages.get("/tree/viktor-vrana")

    const [tree] = page.split(/<section[^>]* data-side-panel/)
    assert.equal(tree!.match(/href="\/tree\/gustav-vrana"/g)?.length, 3)
    assert.equal(readItems(readList(page, "Rodiče")).length, 4)
  })

  it("opens the page of the anchor from its second place too", async () => {
    // Two who are a parent of each other, so that each is their own grandparent.
    const circle = await openPages({
      ...TANGLED_FAMILY,
      persons: TANGLED_FAMILY.persons.map((person) =>
        person.key === "viktor-vrana"
          ? { ...person, parents: ["gustav-vrana"] }
          : person
      ),
    })
    try {
      const { page } = await circle.get("/tree/gustav-vrana")

      assert.deepEqual(readItems(readList(page, "Prarodiče"))[0], [
        "Gustav Vrána, otec osoby Viktor Vrána, stránka osoby, rok narození neznámý, rok úmrtí neznámý, muž, v archivu má aspoň jednoho rodiče",
        "/persons/gustav-vrana",
      ])
      assert.equal(page.match(/<a [^>]*data-is-anchor/g)?.length, 1)
      // Only the two chosen numbers of generations lead to the same tree.
      assert.equal(page.match(/href="\/tree\/gustav-vrana"/g)?.length, 2)
    } finally {
      circle.close()
    }
  })
})