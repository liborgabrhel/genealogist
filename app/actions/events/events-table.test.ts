import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { createLargeArchive } from "../../fake/large-archive.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"
import {
  findLink,
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"

describe("the list of the events", () => {
  let pages: OpenPages

  beforeEach(async () => {
    pages = await openPages(NOVOTNY_FAMILY)
  })

  afterEach(() => pages.close())

  const readRows = async (search: string) =>
    (await pages.get(`/events?layout=list${search}`)).page
      .split(/(?=<tr)/)
      .slice(2)

  const readRow = async (id: string) =>
    [...(await readRows("")), ...(await readRows("&page=2"))].find((row) =>
      row.includes(`id="event-link-${id}"`)
    )!

  it("has the same events as the timeline, in the same order", async () => {
    const readIds = async (search: string) =>
      [
        ...(await pages.get(`/events?${search}`)).page.matchAll(
          /id="event-link-([^"]+)"/g
        ),
      ].map(([, id]) => id)
    for (const search of ["page=1", "page=2", "dates=missing"]) {
      assert.deepEqual(
        await readIds(`layout=list&${search}`),
        await readIds(search)
      )
    }
  })

  it("says when, what, who and where, and leads to the form", async () => {
    const wedding = await readRow("svatba-novotnych")
    assert.match(
      readText(wedding),
      /\|12\. 5\. 1923\|Sňatek\|Marie Novotná, Josef Novotný\|Kutná Hora, sv\. Jakub\|Upravit\|událost: Sňatek: Marie Novotná, Josef Novotný, 12\. 5\. 1923\|/
    )
    assert.match(
      wedding,
      /href="\/events\/edit-event\/svatba-novotnych\?[^"]*layout=list/
    )
  })

  it("leads to the date where it is to be looked for", async () => {
    const moving = await readRow("odchod-do-vidne")
    assert.match(moving, /data-is-date-missing/)
    assert.match(moving, /href="[^"]*focus=date"/)
    assert.match(readText(moving), /\|1938\?\|/)

    const death = await readRow("umrti-bozeny")
    assert.match(readText(death), /\|datum ponecháno neznámé\|/)
    assert.doesNotMatch(death, /data-is-date-missing|focus=date/)
  })

  it("names three persons and counts the others", async () => {
    pages.close()
    pages = await openPages(createLargeArchive())
    const rows = await readRows("")
    const reunion = rows.find((row) => row.includes("Rodinný sraz"))!
    assert.match(
      readText(reunion),
      /\|Rodinný sraz[^|]*\|bez zařazení:\|[^|]+, [^|]+, [^|]+ a 17 dalších\|/
    )
    assert.doesNotMatch(reunion, /href="\/persons/)
  })

  it("is sorted by its heads, from the first page", async () => {
    const { page } = await pages.get(
      "/events?layout=list&sort=type&toYear=1950&page=2"
    )
    const [, sorted] =
      /<th(?=[^>]*aria-sort="ascending")[^>]*>([\s\S]*?)<\/th>/.exec(page)!
    assert.match(readText(sorted!), /Typ/)
    const hrefs = [...page.matchAll(/<th[^>]*>\s*<a[^>]*href="([^"]+)"/g)].map(
      ([, href]) => href!.replaceAll("&amp;", "&")
    )
    assert.deepEqual(hrefs, [
      "/events?toYear=1950&layout=list",
      "/events?toYear=1950&layout=list&sort=type&order=descending",
      "/events?toYear=1950&layout=list&sort=place",
    ])
  })

  it("keeps the filter when it changes for the timeline, and the page in one order", async () => {
    const read = async (search: string) => {
      const { page } = await pages.get(`/events?${search}`)
      return [findLink(page, "Časová osa"), findLink(page, "Seznam")]
    }
    assert.deepEqual(await read("toYear=2020&page=2"), [
      "/events?toYear=2020&page=2",
      "/events?toYear=2020&layout=list&page=2",
    ])
    assert.equal((await read("layout=list&page=2"))[0], "/events?page=2")
    assert.equal(
      (await read("layout=list&order=descending&page=2"))[0],
      "/events"
    )
  })

  it("has its rows in the order of the address", async () => {
    const rows = await readRows("&order=descending")
    assert.match(readText(rows[0]!), /\|8\. 11\. 2019\|Pohřeb\|/)
  })

  it("keeps the filter on its other pages and counts what it has found", async () => {
    const { page } = await pages.get("/events?layout=list&fromYear=1850")
    const [, found] = /\|Nalezeno (\d+) ·/.exec(readText(page))!
    assert.ok(readText(page).includes(`|1–50 z ${found}|`))
    assert.equal(
      findLink(page, "2"),
      "/events?fromYear=1850&layout=list&page=2"
    )
  })

  it("ignores an order on the timeline, which has one", async () => {
    const { page } = await pages.get("/events?sort=type&order=descending")
    assert.doesNotMatch(page, /href="[^"]*(sort|order)=/)
  })
})