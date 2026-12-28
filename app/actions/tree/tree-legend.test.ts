import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import {
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"

const read = (html: string) =>
  readText(html).replaceAll("|", "").replaceAll(" ,", ",").trim()

/** Each switch with what a screen reader hears, whether it is on, and the address it opens. */
const readSwitches = (page: string) =>
  [...page.matchAll(/<form action="(\/tree\/[^"]+)".*?<\/form>/gs)].map(
    ([form, action]) => {
      const spoken = form.replaceAll(/<b aria-hidden.*?<\/b>/gs, "")
      const query = new URLSearchParams(
        [
          ...form.matchAll(
            /<input name="([^"]+)" type="hidden" value="([^"]+)"/g
          ),
        ].map(([, name, value]) => [name!, value!])
      )
      return [
        read(spoken),
        form.includes('aria-checked="true"'),
        `${action}?${query}`,
      ]
    }
  )

/** The marks of each person who has any, by the name. */
const readMarks = (page: string) =>
  Object.fromEntries(
    [...page.matchAll(/<a [^>]*data-place.*?<\/a>/gs)]
      .map(([node]) => [
        /<b>(.*?)<\/b>/.exec(node)?.[1],
        [...node.matchAll(/data-mark="(\w+)"/g)].map(([, mark]) => mark),
      ])
      .filter(([, marks]) => marks!.length > 0)
  )

const MARKED = "?parentless=marked&incomplete=marked"

describe("the legend of a tree", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages()
  })

  after(() => pages.close())

  const open = async (path: string) => (await pages.get(`/tree/${path}`)).page

  it("turns each thing on or off and leaves the rest", async () => {
    const tree = "/tree/josef-novotny"
    assert.deepEqual(readSwitches(await open("josef-novotny?ancestors=3")), [
      [
        "předci a potomci, zvýraznit čáry",
        true,
        `${tree}?ancestors=3&lines=thin`,
      ],
      [
        "rodiče neuvedeni, zobrazit značky, 2 osoby",
        false,
        `${tree}?ancestors=3&parentless=marked`,
      ],
      [
        "chybí jméno či rok, zobrazit značky, 2 osoby",
        false,
        `${tree}?ancestors=3&incomplete=marked`,
      ],
    ])
    assert.deepEqual(
      readSwitches(
        await open("josef-novotny?lines=thin&parentless=marked")
      ).map(([, isOn, href]) => [isOn, href]),
      [
        [false, `${tree}?parentless=marked`],
        [true, `${tree}?lines=thin`],
        [false, `${tree}?lines=thin&parentless=marked&incomplete=marked`],
      ]
    )
  })

  it("marks whoever has no parents or misses a name or a year", async () => {
    assert.deepEqual(readMarks(await open("josef-novotny")), {})
    assert.deepEqual(readMarks(await open(`josef-novotny${MARKED}`)), {
      "Antonín Novotný": ["parentless"],
      "Terezie Novotná": ["parentless"],
      Novotná: ["incomplete"],
      "Božena Novotná": ["incomplete"],
    })
    assert.deepEqual(readMarks(await open(`maly${MARKED}`)), {
      Malý: ["parentless", "incomplete"],
      "Anna Malá": ["parentless"],
    })
  })

  it("has a mark said in the sentence of the person, while it is shown", async () => {
    const sentence = "narození 1838 až 1842, úmrtí 1901, muž"
    const missing = "rodiče neuvedeni, křestní jméno neuvedeno"
    const page = await open(`maly${MARKED}`)

    assert.match(readText(page), new RegExp(`${sentence}, ${missing}`))
    assert.match(page, new RegExp(`title="Malý, [^"]*, ${missing}"`))
    assert.doesNotMatch(
      readText(await open("maly")),
      new RegExp(`${sentence}, `)
    )
  })

  it("draws no thick line once they are off, and as many others", async () => {
    const count = (page: string, kind: string) =>
      page.split(new RegExp(`<path [^>]*data-kind="${kind}"`)).length - 1
    const thick = await open("josef-novotny")
    const thin = await open("josef-novotny?lines=thin")

    assert.ok(count(thick, "direct") > 0)
    assert.equal(count(thin, "direct"), 0)
    assert.equal(count(thin, "missing"), count(thick, "missing"))
  })

  it("explains the line to a former partner only where there is one", async () => {
    const read = async (path: string) => {
      const page = await open(path)
      return [
        page.includes("bývalí partneři"),
        page.split(/<path [^>]*data-kind="former"/).length - 1,
      ]
    }

    assert.deepEqual(await read("ruzena-hajkova"), [true, 1])
    assert.deepEqual(await read("ruzena-hajkova?lines=thin"), [true, 1])
    assert.deepEqual(await read("anna-novakova"), [false, 0])
  })

  it("has what is on go on to other trees and over a dialog", async () => {
    const query = "lines=thin&parentless=marked"
    const page = await open(`josef-novotny?${query}`)

    assert.ok(page.includes(`href="/tree/anna-novakova?${query}"`))
    const [, dialog] =
      /href="(\/persons\/[^"]*from=tree[^"]*)"/.exec(page) ?? []
    assert.ok(dialog?.includes(query), dialog)
    const { page: opened } = await pages.get(dialog!)
    assert.ok(opened.includes(`href="/tree/josef-novotny?${query}"`))
  })
})