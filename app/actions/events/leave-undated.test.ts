import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"
import {
  findLink,
  openPages,
  type OpenPages,
  readText,
} from "../../fake/open-pages.server.ts"

/** `1938?` in the archive, and to be looked for. */
const MOVING = "odchod-do-vidne"
/** A death without a year that nobody looks for any more. */
const DEATH = "umrti-bozeny"
const WEDDING = "svatba-novotnych"

const TAG = "datum ponecháno neznámé"

describe("an event whose date nobody knows", () => {
  let pages: OpenPages

  beforeEach(async () => {
    pages = await openPages({
      ...NOVOTNY_FAMILY,
      events: [
        ...NOVOTNY_FAMILY.events.filter(({ persons }) =>
          ["josef-novotny", "bozena-novotna"].includes(persons[0]!)
        ),
        ...Array.from({ length: 50 }, () => ({
          date: "1700",
          persons: [],
          type: "Setkání",
        })),
      ],
    })
  })

  afterEach(() => pages.close())

  /** The entry of the event on the page, from its beginning to that of the next one. */
  function readEntry(page: string, eventId: string): string {
    const entry = page
      .split(/(?=<li [^>]*data-role=)/)
      .find((part) => part.includes(`id="event-link-${eventId}"`))
    assert.ok(entry !== undefined, `${eventId} is not on the page`)
    return entry
  }

  const readCard = async (eventId: string) =>
    readEntry((await pages.get("/events?page=2")).page, eventId)

  const leave = (eventId: string) =>
    pages.post(`/events/leave-undated/${eventId}?page=2`)

  it("asks for it on its card, an estimate included", async () => {
    const card = await readCard(MOVING)
    assert.match(card, /^<li [^>]*data-is-date-missing/)
    assert.match(card, /^<li [^>]*data-is-doubtful/)
    assert.match(
      readText(card),
      /\|Doplnit datum\|: Odchod do Vídně za prací\|Ponechat datum neznámé\|: Odchod do Vídně za prací\|/
    )
    assert.equal(
      findLink(card, "Doplnit datum: Odchod do Vídně za prací"),
      `/events/edit-event/${MOVING}?page=2&focus=date`
    )
    assert.doesNotMatch(await readCard(WEDDING), /date-missing|event-date-/)
  })

  it("is left without one, and is looked for again", async () => {
    const { location, response } = await leave(MOVING)
    assert.equal(location, `/events?page=2&event=${MOVING}&focus=date`)
    const page = await pages.follow(response)
    const text = readText(page)
    assert.ok(
      text.includes(
        "|Datum ponecháno neznámé — Odchod do Vídně za prací|Označit k dohledání|"
      )
    )
    const card = readEntry(page, MOVING)
    assert.doesNotMatch(card, /data-is-date-missing|data-is-doubtful/)
    assert.ok(readText(card).includes(`|${TAG}|`))
    assert.ok(readText(card).includes("|1938?|"))
    assert.doesNotMatch(card, /Doplnit datum|Ponechat datum/)
    assert.match(card, /<button(?=[^>]* autofocus)[^>]*id="event-date-/)

    const [, wayBack] = /action="(\/events\/ask-for-date\/[^"]+)"/.exec(card)!
    const asked = await pages.post(wayBack!)
    assert.equal(asked.location, location)
    const back = await pages.follow(asked.response)
    assert.ok(
      readText(back).includes(
        "|Datum označeno k dohledání — Odchod do Vídně za prací|"
      )
    )
    assert.match(readEntry(back, MOVING), /data-is-date-missing/)
  })

  it("takes the same answer twice", async () => {
    await leave(MOVING)
    const { response } = await leave(MOVING)
    assert.match(readText(await pages.follow(response)), /ponecháno neznámé — /)
  })

  it("takes two answers at once, and another save beside them", async () => {
    const answers = await Promise.all([
      leave(MOVING),
      leave(MOVING),
      leave(DEATH),
    ])
    for (const { response } of answers) {
      const text = readText(await pages.follow(response))
      assert.match(text, /Datum ponecháno neznámé — /)
    }
  })

  it("opens its form at the date", async () => {
    const { page } = await pages.get(
      `/events/edit-event/${MOVING}?page=2&focus=date`
    )
    assert.match(page, /<input(?=[^>]* name="date")[^>]* autofocus/)
    // Not the title, which has it in the form that is opened to be read.
    assert.doesNotMatch(page, /<h2[^>]* autofocus/)
  })

  it("keeps the date it has got meanwhile", async () => {
    const { location, response } = await leave(WEDDING)
    assert.equal(location, `/events?page=2&event=${WEDDING}`)
    assert.equal(response.headers.get("Set-Cookie"), null)
    assert.ok(!readText(await readCard(WEDDING)).includes(TAG))
  })

  it("leads to the page its date has moved it to meanwhile", async () => {
    const { location } = await pages.post(
      `/events/leave-undated/${WEDDING}?page=1`
    )
    assert.equal(location, `/events?page=2&event=${WEDDING}`)
  })

  it("is said to be missing when it is deleted", async () => {
    const { page, response } = await leave("nic")
    assert.equal(response.status, 404)
    assert.equal(findLink(page, "Zpět na události"), "/events?page=2")
  })

  it("comes back to its page with the reason when the database refuses", async () => {
    pages.trouble("locked")
    const { location, response } = await leave(MOVING)
    assert.equal(location, `/events?page=2&event=${MOVING}&focus=date`)
    const cookie = decodeURIComponent(response.headers.get("Set-Cookie")!)
    assert.match(cookie, /Uložit se nepovedlo/)
    assert.match(cookie, /Zkusit znovu/)
  })

  it("has no answer any more once its form fills the date in", async () => {
    const correct = (date: string) =>
      pages.post(`/events/edit-event/${DEATH}?page=2`, {
        date,
        owners: "bozena-novotna",
        type: "Úmrtí",
      })
    assert.equal((await correct("1990?")).location, "/events?page=2")
    assert.ok(readText(await readCard(DEATH)).includes(TAG))

    assert.equal((await correct("1990")).location, "/events?page=2")
    assert.ok(!readText(await readCard(DEATH)).includes(TAG))

    assert.equal((await correct("")).location, "/events?page=2")
    assert.match(await readCard(DEATH), /data-is-date-missing/)
  })

  it("has no answer any more once the form of its person fills the date in", async () => {
    const { response } = await pages.post(
      "/persons/edit-person/bozena-novotna",
      {
        "birth.date": "1. 12. 1939",
        "birth.recordedDate": "1. 12. 1939",
        "death.date": "1990",
        firstName: "Božena",
        lastName: "Novotná",
      }
    )
    assert.equal(response.status, 303)
    const card = readText(await readCard(DEATH))
    assert.ok(card.includes("|1990|"))
    assert.ok(!card.includes(TAG))
  })

  it("keeps its answer when it is deleted and brought back", async () => {
    const question = `/events/delete-event/${DEATH}?page=2`
    const { page } = await pages.get(question)
    const version = /name="version" value="([^"]+)"/.exec(page)![1]!
    const { response } = await pages.post(question, { version })
    const [, wayBack] = /action="(\/events\/restore-event\/[^"]+)"/.exec(
      await pages.follow(response)
    )!
    await pages.post(wayBack!)
    assert.ok(readText(await readCard(DEATH)).includes(TAG))
  })

  it("has the tag and no buttons on the page of its person", async () => {
    const readPerson = async (id: string) =>
      (await pages.get(`/persons/${id}`)).page
    const left = readEntry(await readPerson("bozena-novotna"), DEATH)
    assert.ok(readText(left).includes(`|${TAG}|`))
    assert.doesNotMatch(left, /data-is-doubtful/)

    const missing = readEntry(await readPerson("josef-novotny"), MOVING)
    assert.match(missing, /data-is-doubtful/)
    assert.doesNotMatch(missing, /Doplnit datum|Ponechat datum/)
  })
})