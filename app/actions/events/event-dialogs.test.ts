import * as assert from "remix/assert"
import { afterEach, describe, it } from "remix/test"

import { type FakeArchive } from "../../fake/fake-archive.ts"
import { createLargeArchive } from "../../fake/large-archive.ts"
import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import {
  findLink,
  openPages,
  type OpenPages,
  readDialog,
  readText,
} from "../../fake/open-pages.server.ts"

const WEDDING = "/events/edit-event/svatba-novotnych"
/** Of the large archive, on its first page. */
const FEAST = "/events/edit-event/slavnost"
const NOBODYS = "/events/delete-event/bez-osob"

describe("the dialogs about an event over all events", () => {
  let pages: OpenPages | undefined

  afterEach(() => {
    pages?.close()
    pages = undefined
  })

  const open = async (archive?: FakeArchive) => {
    pages = await openPages(archive)
    return pages
  }

  /** What the question sends when it is confirmed. */
  async function confirm({ get, post }: OpenPages, path: string) {
    const { page } = await get(path)
    const version = /name="version" value="([^"]+)"/.exec(page)![1]!
    return post(path, { version })
  }

  const readWayBack = (page: string) =>
    /action="(\/events\/restore-event\/[^"]+)"/.exec(page)![1]!

  /** The heading of the page, not of the dialog over it. */
  const isOverEvents = (page: string) =>
    /<h1[^>]*>(<!--.*?-->)*Události/.test(page)

  it("open from a card and lead back to the same page of the events", async () => {
    const { get } = await open(createLargeArchive())
    const { page } = await get("/events?page=2")
    const [, id] = /href="\/events\/edit-event\/([^"?]+)\?page=2"/.exec(page)!
    const form = await get(`/events/edit-event/${id}?page=2`)
    assert.ok(isOverEvents(form.page))
    assert.match(readText(form.page), /\|Strana 2 z \d+\|/)
    assert.match(
      readDialog(form.page),
      /data-dialog-close[^>]*href="\/events\?page=2"/
    )
    const question = `/events/delete-event/${id}?page=2`
    assert.equal(findLink(form.page, "Smazat událost"), question)
    assert.match(
      readDialog((await get(question)).page),
      new RegExp(
        `data-dialog-close[^>]*href="/events/edit-event/${id}\\?page=2"`
      )
    )
  })

  it("name the event on the link as its card does", async () => {
    const { get } = await open()
    const text = readText((await get("/events")).page)
    assert.ok(
      text.includes(
        "|Upravit|událost: Sňatek: Marie Novotná, Josef Novotný, 12. 5. 1923|"
      )
    )
  })

  it("return the form with what is wrong with it", async () => {
    const { post } = await open()
    const { page, response } = await post(`${WEDDING}?page=1`, {
      date: "kdysi",
      owners: ["josef-novotny", "marie-novotna"],
      type: "Sňatek",
    })
    assert.equal(response.status, 400)
    assert.ok(isOverEvents(page))
    assert.match(readDialog(page), / value="kdysi"/)
  })

  it("say where the event went when its date has moved it to another page", async () => {
    const { follow, get, post } = await open(createLargeArchive())
    const save = (date: string) =>
      post(FEAST, {
        date,
        name: "Slavnost",
        owners: "person-0-1",
        type: "Sraz",
      })

    const stayed = await save("1857")
    assert.equal(stayed.location, "/events")
    assert.doesNotMatch(await follow(stayed.response), /Teď je na straně/)

    const page = await follow((await save("2023")).response)
    const text = readText(page)
    assert.match(text, /\|Uloženo — Slavnost\|/)
    const [, number] =
      /\|Teď je na straně (\d+) z \d+\.\|Ukázat událost\|/.exec(text)!
    const link = `/events?page=${number}&event=slavnost`
    assert.equal(findLink(page, "Ukázat událost"), link)
    assert.match(page, /aria-label="Ukázat událost: Slavnost"/)

    const shown = (await get(link)).page
    assert.match(
      shown,
      /<a(?=[^>]* autofocus)(?=[^>]* id="event-link-slavnost")/
    )
    // The next page and the forms are not about that event.
    assert.doesNotMatch(shown, /href="[^"]*event=slavnost/)
  })

  it("delete an event for everybody and bring it back", async () => {
    const opened = await open()
    const { follow, get, post } = opened
    const question = WEDDING.replace("edit-event", "delete-event")
    assert.match(
      readText(readDialog((await get(question)).page)),
      /\|Komu událost zmizí z časové osy\|/
    )
    const { location, response } = await confirm(opened, question)
    assert.equal(location, "/events")
    const page = await follow(response)
    assert.match(readText(page), /\|Smazáno — událost Sňatek: [^|]+\|Vrátit\|/)
    assert.ok(!page.includes(WEDDING))

    const restored = await post(readWayBack(page))
    assert.equal(restored.location, "/events")
    const back = await follow(restored.response)
    assert.match(readText(back), /\|Vráceno — událost Sňatek/)
    assert.ok(back.includes(`href="${WEDDING}"`))
  })

  it("delete an event that has nobody, and bring it back too", async () => {
    const opened = await open(createLargeArchive())
    const question = readText(readDialog((await opened.get(NOBODYS)).page))
    assert.match(question, /\|Zapsaná událost\|Neurčený typ\|/)
    assert.doesNotMatch(question, /časové osy|zůstan/)

    const page = await opened.follow((await confirm(opened, NOBODYS)).response)
    assert.match(readText(page), /\|Smazáno — událost Neurčený typ\|/)
    const { response } = await opened.post(readWayBack(page))
    const back = await opened.follow(response)
    assert.match(readText(back), /\|Vráceno — událost Neurčený typ\|/)
    assert.ok(back.includes('href="/events/edit-event/bez-osob"'))
  })

  it("keep the page of the events after a deletion and a return", async () => {
    const opened = await open(createLargeArchive())
    const { page } = await opened.get("/events?page=2")
    const [, id] = /\/events\/edit-event\/([^"?]+)\?page=2/.exec(page)!
    const deletion = await confirm(opened, `/events/delete-event/${id}?page=2`)
    assert.equal(deletion.location, "/events?page=2")
    const wayBack = readWayBack(await opened.follow(deletion.response))
    assert.equal((await opened.post(wayBack)).location, "/events?page=2")
  })

  it("say on which page an event is that came back to another one", async () => {
    const opened = await open(createLargeArchive())
    const page = await opened.follow((await confirm(opened, NOBODYS)).response)
    const { response } = await opened.post(`${readWayBack(page)}?page=2`)
    const back = await opened.follow(response)
    assert.match(readText(back), /\|Je na straně 1 z \d+\.\|Ukázat událost\|/)
    assert.equal(findLink(back, "Ukázat událost"), "/events?event=bez-osob")
  })

  it("lead to the marriage of a corrected wedding and back to the same page", async () => {
    const { follow, get, post } = await open({
      ...MARRIED_PAIR,
      events: [
        ...Array.from({ length: 50 }, () => ({
          date: "1900",
          persons: [],
          type: "Setkání",
        })),
        {
          date: "1920",
          key: "obrad",
          persons: MARRIED_PAIR.persons.map(({ key }) => key),
          type: "Setkání",
        },
      ],
      relationships: [],
    })
    const [first, second] = MARRIED_PAIR.persons.map(({ key }) => key)
    const saved = await post("/events/edit-event/obrad?page=2", {
      date: "1920",
      owners: [first!, second!],
      type: "Sňatek",
    })
    assert.equal(saved.location, "/events?page=2")
    const page = await follow(saved.response)
    const link = findLink(page, "Přidat manželství")!
    assert.match(link, /^\/persons\/add-relationship\/.+[?&]from=events(&|$)/)

    // What belongs to the list of persons is not carried on.
    const form = (await get(`${link}&search=novot&sort=birth`)).page
    assert.ok(isOverEvents(form))
    assert.match(
      readDialog(form),
      /data-dialog-close[^>]*href="\/events\?page=2"/
    )
    const [, action] = /<form[^>]* action="([^"]+)"/.exec(readDialog(form))!
    assert.doesNotMatch(action!, /search|sort/)
    const { searchParams } = new URL(link, "http://localhost")
    const relationship = await post(action!, {
      partnership: "spouse",
      relative: [...searchParams.values()].find((value) =>
        [first, second].includes(value)
      )!,
      relativeSource: "existing",
      role: "partner",
    })
    assert.equal(relationship.location, "/events?page=2")
  })

  it("lead back to the events from an event that is not there", async () => {
    const { get } = await open()
    for (const dialog of ["edit-event", "delete-event"]) {
      const { page, response } = await get(`/events/${dialog}/nic?page=2`)
      assert.equal(response.status, 404)
      assert.equal(findLink(page, "Zpět na události"), "/events?page=2")
    }
  })
})