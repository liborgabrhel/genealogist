import * as assert from "remix/assert"
import { afterEach, describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakeEvent,
} from "../../fake/fake-archive.ts"
import { createLargeArchive } from "../../fake/large-archive.ts"
import {
  findLink,
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"

function event(key: string, type: string, date: string): FakeEvent {
  return { date, key, name: key, persons: ["jana"], type }
}

const ARCHIVE: FakeArchive = {
  ...EMPTY_ARCHIVE,
  events: [
    event("prvni", "Křest", "1900"),
    event("druha", "Křest", "1950"),
    event("treti", "Sraz", "1931"),
    event("odhad", "Sraz", "1938?"),
    event("bez-roku", "Sraz", "neznámé"),
    { ...event("nedatovana", "Sraz", "neznámé"), isLeftUndated: true },
  ],
  persons: [
    {
      key: "jana",
      firstName: "Jana",
      isAlive: true,
      lastName: "Zkušební",
      parents: [],
    },
  ],
}

describe("the filter of the events", () => {
  let pages: OpenPages | undefined

  afterEach(() => {
    pages?.close()
    pages = undefined
  })

  const open = async (archive = ARCHIVE) => {
    pages = await openPages(archive)
    return pages
  }

  const readIds = (page: string) =>
    [...page.matchAll(/id="event-link-([^"]+)"/g)].map(([, id]) => id)

  /** The id of a type is made when it is written. */
  const readType = (page: string, name: string) =>
    new RegExp(`<option[^>]*value="([^"]+)"[^>]*>(?:<!--.*?-->)*${name}`).exec(
      page
    )![1]!

  /** What an event sends when only its date is corrected. */
  const correct = (key: string, search: string, type: string, date: string) =>
    pages!.post(`/events/edit-event/${key}${search}`, {
      date,
      name: key,
      owners: "jana",
      type,
    })

  it("is in the address, each part of it and all at once", async () => {
    const { get } = await open()
    const { page } = await get("/events")
    const type = readType(page, "Sraz")
    const read = async (search: string) =>
      readIds((await get(`/events?${search}`)).page)

    assert.deepEqual(await read(`eventType=${type}`), [
      "treti",
      "odhad",
      "bez-roku",
      "nedatovana",
    ])
    assert.deepEqual(await read("dates=missing"), ["odhad", "bez-roku"])
    assert.deepEqual(await read("fromYear=1931&toYear=1940"), [
      "treti",
      "odhad",
    ])
    assert.deepEqual(await read("toYear=1900"), ["prvni"])
    assert.deepEqual(
      await read(`eventType=${type}&dates=missing&fromYear=1931`),
      ["odhad"]
    )
  })

  it("is nothing where the address makes no sense", async () => {
    const { get } = await open()
    const { page } = await get(
      "/events?eventType=nic&dates=kdysi&layout=mapa&sort=barva&order=nahodou"
    )
    assert.equal(readIds(page).length, ARCHIVE.events.length)
    assert.match(readText(page), /\|6 událostí · 1900–1950\|/)
    assert.ok(!page.includes("eventType=nic"))
  })

  it("shows what is chosen and counts what it has found", async () => {
    const { get } = await open()
    const { page } = await get("/events?dates=missing&fromYear=1931")
    const text = readText(page)
    assert.match(text, /\|Všechny typy\|Sraz \(1\)\|Křest \(0\)\|/)
    assert.match(page, /<input(?=[^>]* name="dates")[^>]* checked/)
    assert.match(page, /<input(?=[^>]* name="fromYear")[^>]* value="1931"/)
    assert.match(text, /\|Nalezeno 1 · celkem 6 událostí\|Zrušit filtr\|/)
    assert.match(
      text,
      /\|1 událost je bez roku, rozsah let ji proto vynechává\.\|/
    )
    assert.equal(findLink(page, "Zrušit filtr"), "/events")
  })

  it("says in words how many events have no year", async () => {
    const readSentence = async (count: number) => {
      const events = Array.from({ length: count }, (_, index) =>
        event(`bez-${index}`, "Sraz", "neznámé")
      )
      const { close, get } = await openPages({ ...ARCHIVE, events })
      const text = readText((await get("/events?fromYear=1900")).page)
      close()
      return /\|([^|]*bez roku[^|]*)\|/.exec(text)![1]
    }
    assert.equal(
      await readSentence(2),
      "2 události jsou bez roku, rozsah let je proto vynechává."
    )
    assert.equal(
      await readSentence(5),
      "5 událostí je bez roku, rozsah let je proto vynechává."
    )
  })

  it("turns round a range that is written from its end", async () => {
    const { get } = await open()
    const { page } = await get("/events?fromYear=1940&toYear=1931")
    assert.deepEqual(readIds(page), ["treti", "odhad"])
    assert.match(page, /<input(?=[^>]* name="fromYear")[^>]* value="1931"/)
    assert.match(page, /<input(?=[^>]* name="toYear")[^>]* value="1940"/)
  })

  it("asks for a year it cannot read, and uses the rest", async () => {
    const { get } = await open()
    for (const [years, name] of [
      ["fromYear=19&toYear=1940", "fromYear"],
      ["fromYear=1931&toYear=lip", "toYear"],
      ["fromYear=0999", "fromYear"],
    ] as const) {
      const { page } = await get(`/events?dates=missing&${years}`)
      assert.deepEqual(readIds(page), ["odhad", "bez-roku"])
      assert.match(
        readText(page),
        /\|Napiš rok čtyřmi číslicemi, třeba 1931\.\|/
      )
      const [field] = /<input[^>]*aria-invalid="true"[^>]*>/.exec(page)!
      assert.ok(field.includes(`name="${name}"`), years)
      assert.match(field, / autofocus/)
      const [, errorId] = /aria-describedby="([^"]+)"/.exec(field)!
      assert.ok(page.includes(`id="${errorId}"`))
      assert.doesNotMatch(page, /href="[^"]*(from|to)Year=/)
    }
  })

  it("leaves what is empty out of the address without a script", async () => {
    const { get } = await open()
    const { response } = await get(
      "/events?eventType=&dates=missing&fromYear=&toYear=1940&layout=list"
    )
    assert.equal(
      response.headers.get("Location"),
      "/events?dates=missing&toYear=1940&layout=list"
    )
  })

  it("keeps the layout and its order, and starts on the first page", async () => {
    const { get } = await open(createLargeArchive())
    const { page } = await get(
      "/events?layout=list&sort=place&order=descending&toYear=2000&page=2"
    )
    const [form] = /<form(?=[^>]*role="search")[\s\S]*?<\/form>/.exec(page)!
    const hidden = [
      ...form.matchAll(/<input(?=[^>]*type="hidden")[^>]*>/g),
    ].map(([field]) => [
      / name="([^"]+)"/.exec(field)![1],
      / value="([^"]+)"/.exec(field)![1],
    ])
    assert.deepEqual(Object.fromEntries(hidden), {
      layout: "list",
      order: "descending",
      sort: "place",
    })
    assert.equal(
      findLink(page, "Zrušit filtr"),
      "/events?layout=list&sort=place&order=descending"
    )
  })

  it("offers the way out when it finds nothing", async () => {
    const { get } = await open()
    const type = readType((await get("/events")).page, "Křest")
    const read = async (search: string) => {
      const { page } = await get(`/events?${search}`)
      assert.match(page, /<a(?=[^>]* id="clear-event-filter")/)
      assert.doesNotMatch(page, / autofocus/)
      return readText(page)
    }
    assert.match(
      await read(`eventType=${type}&dates=missing&fromYear=1700&toYear=1750`),
      /\|Filtru neodpovídá žádná událost\|Vybráno: Křest, jen s datem k dohledání, roky 1700–1750\. Zkus změnit výběr\.\|Zrušit filtr\|/
    )
    assert.match(await read("fromYear=1951"), /\|Vybráno: roky od 1951\. /)
    assert.match(await read("toYear=1899"), /\|Vybráno: roky do 1899\. /)
  })

  it("is glad when no date is left to look for", async () => {
    const { get } = await open({
      ...ARCHIVE,
      events: ARCHIVE.events.filter(({ isLeftUndated }) => isLeftUndated),
    })
    assert.match(
      readText((await get("/events?dates=missing")).page),
      /\|Žádné datum nezbývá k dohledání\|Filtr vynechává události, u kterých je datum ponecháno neznámé\.\|Zrušit filtr\|/
    )
  })

  it("stays through correcting, deleting and bringing back", async () => {
    const { follow, get, post } = await open()
    const search = "?fromYear=1931&toYear=1940&layout=list"
    const { page } = await get(`/events/edit-event/treti${search}`)
    assert.deepEqual(readIds(page), ["treti", "odhad"])
    assert.equal(
      (await correct("treti", search, "Sraz", "1932")).location,
      `/events${search}`
    )

    const question = `/events/delete-event/treti${search}`
    const version = /name="version" value="([^"]+)"/.exec(
      (await get(question)).page
    )![1]!
    const deleted = await post(question, { version })
    assert.equal(deleted.location, `/events${search}`)
    const [, wayBack] = /action="(\/events\/restore-event\/[^"]+)"/.exec(
      await follow(deleted.response)
    )!
    assert.equal((await post(wayBack!)).location, `/events${search}`)
  })

  it("says that a corrected event is out of it, and how to see it", async () => {
    const { follow, get } = await open()
    const search = "?fromYear=1931&toYear=1940"
    const { response } = await correct("treti", search, "Sraz", "1950")
    const page = await follow(response)
    assert.match(
      readText(page),
      /\|Událost už neodpovídá filtru\.\|Zrušit filtr a ukázat událost\|/
    )
    const link = findLink(page, "Zrušit filtr a ukázat událost")!
    assert.equal(link, "/events?event=treti")
    assert.match(
      (await get(link)).page,
      /<a(?=[^>]* autofocus)(?=[^>]* id="event-link-treti")/
    )
  })

  it("says nothing when a missing date has been filled in", async () => {
    const { follow } = await open()
    const filled = await correct("odhad", "?dates=missing", "Sraz", "1938")
    assert.doesNotMatch(await follow(filled.response), /neodpovídá filtru/)

    const both = await correct(
      "bez-roku",
      "?dates=missing&toYear=1940",
      "Sraz",
      "1950"
    )
    assert.match(await follow(both.response), /Událost už neodpovídá filtru/)
  })

  it("goes on to the next missing date once one is left unknown", async () => {
    const { follow, post } = await open()
    const leave = (key: string) =>
      post(`/events/leave-undated/${key}?dates=missing`)

    assert.equal(
      (await leave("odhad")).location,
      "/events?dates=missing&event=bez-roku&focus=date"
    )
    const last = await leave("bez-roku")
    assert.equal(last.location, "/events?dates=missing&focus=date")
    const page = await follow(last.response)
    assert.match(readText(page), /\|Žádné datum nezbývá k dohledání\|/)
    assert.match(page, /<a(?=[^>]* autofocus)(?=[^>]* id="clear-event-filter")/)

    const [, wayBack] = /action="(\/events\/ask-for-date\/[^"]+)"/.exec(page)!
    assert.equal(
      (await post(wayBack!)).location,
      "/events?dates=missing&event=bez-roku&focus=date"
    )
  })

  it("goes to another missing date when the answer comes twice", async () => {
    const { post } = await open()
    const path = "/events/leave-undated/bez-roku?dates=missing"
    await post(path)
    assert.equal(
      (await post(path)).location,
      "/events?dates=missing&event=odhad&focus=date"
    )
  })

  it("leads to the page a date asked for again is on", async () => {
    const { post } = await open({
      ...ARCHIVE,
      events: Array.from({ length: 51 }, (_, index) =>
        event(`e-${index + 10}`, "Sraz", "neznámé")
      ),
    })
    const answer = (action: string) =>
      post(`/events/${action}/e-60?dates=missing`)
    await answer("leave-undated")
    assert.equal(
      (await answer("ask-for-date")).location,
      "/events?dates=missing&page=2&event=e-60&focus=date"
    )
  })

  it("says that an event has got a date meanwhile", async () => {
    const { follow, post } = await open()
    const { location, response } = await post(
      "/events/leave-undated/treti?dates=missing"
    )
    assert.equal(location, "/events?dates=missing&event=odhad&focus=date")
    assert.match(
      readText(await follow(response)),
      /\|Událost už neodpovídá filtru\.\|/
    )
  })
})