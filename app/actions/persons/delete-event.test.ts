import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  findLink,
  openPages,
  type OpenPages,
  readDialog,
  readText,
} from "../../fake/open-pages.server.ts"

const VIEW = "?search=novot&sort=birth"
const WEDDING = "/persons/delete-event/josef-novotny/svatba-novotnych"
const FALL = "/persons/delete-event/terezie-novotna/padl-na-fronte"
const MEETING = "/persons/delete-event/vojtech-novotny/rodinny-sraz"

describe("deleting an event", () => {
  let pages: OpenPages

  beforeEach(async () => {
    pages = await openPages()
  })

  afterEach(() => pages.close())

  async function ask(path: string) {
    const { page, response } = await pages.get(path)
    assert.equal(response.status, 200)
    return readText(readDialog(page))
  }

  /** What the question sends when it is confirmed. */
  async function readQuestion(path: string) {
    const { page } = await pages.get(path)
    return { version: /name="version" value="([^"]+)"/.exec(page)![1]! }
  }

  const confirm = async (path: string) =>
    pages.post(path, await readQuestion(path))

  const readWayBack = (page: string) =>
    /action="(\/persons\/restore-event\/[^"]+)"/.exec(page)?.[1]

  /** Deletes the event and says where the way back leads. */
  const remove = async (path: string) =>
    readWayBack(await pages.follow((await confirm(path)).response))!

  const restore = async (path: string) => {
    const { location, response } = await pages.post(path)
    return { location, page: await pages.follow(response) }
  }

  const removePerson = (id: string) =>
    pages.post(`/persons/delete-person/${id}`)

  it("is offered in the form, and asks first over the page of the person", async () => {
    const form = await pages.get(
      `/persons/edit-event/josef-novotny/svatba-novotnych${VIEW}`
    )
    assert.equal(findLink(form.page, "Smazat událost"), WEDDING + VIEW)
    const { page } = await pages.get(WEDDING + VIEW)
    assert.match(page, /<h1[^>]*>[^]*?Josef Novotný/)
    assert.match(
      readDialog(page),
      /data-dialog-close[^>]*href="\/persons\/edit-event\/josef-novotny\/svatba-novotnych\?search=novot&sort=birth"/
    )
    assert.equal(
      findLink((await pages.get(WEDDING)).page, "Smazat událost"),
      undefined
    )
  })

  it("names whose timelines it leaves, and what goes with it", async () => {
    const wedding = await ask(WEDDING)
    assert.match(
      wedding,
      /^\|Smazat událost\?\|Zapsaná událost\|Sňatek: Marie Novotná, Josef Novotný\|/
    )
    assert.match(
      wedding,
      /\|Komu událost zmizí z časové osy\|Čí je to událost:\|Marie Novotná, Josef Novotný\|/
    )
    assert.match(wedding, /\|Všechny osoby v archivu zůstanou\.\|Po smazání se/)

    const fall = await ask(FALL)
    assert.match(fall, /\|Zapsaná událost\|Padl na frontě\|Úmrtí ·\|/)
    assert.match(
      fall,
      /\|Čí je to událost:\|Alois Malý\|S kým jen souvisí:\|Terezie Novotná\|/
    )
    assert.match(
      fall,
      /\|Bez zapsaného vlastního úmrtí zůstane:\|Alois Malý\. Pokud žije, po smazání zapni „Žijící“/
    )

    const meeting = await ask(MEETING)
    assert.match(meeting, /\|Bez zařazení:\|/)
    assert.doesNotMatch(meeting, /Čí je to událost|S kým jen souvisí/)
  })

  it("leaves every timeline and comes back to all of them", async () => {
    const before = await pages.get("/persons/marie-novotna")
    assert.match(before.page, /Upravit[^]*?událost: Sňatek/)
    const question = await readQuestion(WEDDING)
    const deleted = await pages.post(WEDDING + VIEW, question)
    assert.equal(deleted.location, `/persons/josef-novotny${VIEW}`)
    const page = await pages.follow(deleted.response)
    assert.match(page, /Smazáno — událost Sňatek: Marie Novotná, Josef Novotný/)
    for (const id of ["josef-novotny", "marie-novotna"]) {
      const person = await pages.get(`/persons/${id}`)
      assert.doesNotMatch(person.page, /událost: Sňatek/)
    }

    // Sent again, it answers with the same way back.
    const again = await pages.post(WEDDING + VIEW, question)
    const wayBack = readWayBack(page)!
    assert.equal(readWayBack(await pages.follow(again.response)), wayBack)

    for (let press = 0; press < 2; press++) {
      const restored = await restore(wayBack)
      assert.equal(restored.location, `/persons/josef-novotny${VIEW}`)
      assert.match(
        restored.page,
        /Vráceno — událost Sňatek: Marie Novotná, Josef Novotný/
      )
    }
    const after = await pages.get("/persons/marie-novotna")
    assert.equal(readText(after.page), readText(before.page))
  })

  it("leads to whoever has lost their death, whose years are gone everywhere", async () => {
    const page = await pages.follow((await confirm(FALL)).response)
    assert.match(page, /Smazáno — událost Padl na frontě/)
    assert.match(
      page,
      /Osoba Alois Malý už nemá zapsané vlastní úmrtí\. Pokud žije, zapni „Žijící“\./
    )
    assert.match(page, /href="\/persons\/edit-person\/alois-maly"/)
    const alois = await pages.get("/persons/alois-maly")
    assert.doesNotMatch(alois.page, /1916/)
  })

  it("asks again when the event is another one by now", async () => {
    const question = await readQuestion(WEDDING)
    await removePerson("marie-novotna")
    const { page, response } = await pages.post(WEDDING, question)
    assert.equal(response.status, 409)
    const text = readText(readDialog(page))
    assert.match(
      text,
      /\|Událost se mezitím změnila\.\| ?Nic se nesmazalo\. Zkontroluj, co se smaže\.\|/
    )
    assert.match(text, /\|Čí je to událost:\|Josef Novotný\|/)
    assert.match(text, /\|Osoba v archivu zůstane\.\|/)
    assert.equal((await confirm(WEDDING)).response.status, 303)
  })

  it("asks again when somebody has corrected the event itself", async () => {
    const question = await readQuestion(FALL)
    const corrected = await pages.post(
      FALL.replace("delete-event", "edit-event"),
      {
        type: "Úmrtí",
        date: "1917",
        owners: "alois-maly",
        related: "terezie-novotna",
      }
    )
    assert.equal(corrected.response.status, 303)
    const { page, response } = await pages.post(FALL, question)
    assert.equal(response.status, 409)
    assert.match(
      readText(readDialog(page)),
      /Zapsaná událost\|Úmrtí: Alois Malý\|1917/
    )
  })

  it("does not come back beside another death, until it is corrected", async () => {
    const wayBack = await remove(FALL)
    const fields = {
      type: "Úmrtí",
      date: "1917",
      owners: "alois-maly",
    }
    const added = await pages.post("/persons/add-event/alois-maly", fields)
    assert.equal(added.response.status, 303, readText(readDialog(added.page)))
    const refused = await restore(wayBack)
    assert.equal(refused.location, "/persons/terezie-novotna")
    assert.match(
      refused.page,
      /Událost se nevrátila\. Alois Malý už má v archivu jiné vlastní úmrtí\./
    )
    assert.match(refused.page, /Nech tuhle stránku otevřenou\./)
    assert.equal(readWayBack(refused.page), wayBack)

    const { page } = await pages.get("/persons/alois-maly")
    const other = findLink(page, "Upravit událost: Úmrtí, 1917")!
    await confirm(other.replace("edit-event", "delete-event"))
    assert.match((await restore(wayBack)).page, /Vráceno — událost Padl/)
  })

  it("comes back to those who are left, on a page of one of them", async () => {
    const wayBack = await remove(WEDDING)
    await removePerson("josef-novotny")
    const { location, page } = await restore(wayBack)
    assert.equal(location, "/persons/marie-novotna")
    assert.match(page, /Vráceno — událost Sňatek: Marie Novotná/)
    assert.match(page, /Chybí osoba Josef Novotný, která už v archivu není\./)
  })

  it("does not come back when nobody is left, and says it over the list", async () => {
    const wayBack = await remove(WEDDING)
    await removePerson("josef-novotny")
    await removePerson("marie-novotna")
    const { location, page } = await restore(wayBack)
    assert.equal(location, "/persons")
    assert.match(
      page,
      /V archivu už není nikdo z osob připojených k události\./
    )
    assert.equal(readWayBack(page), undefined)
  })

  it("offers another try when the database is locked", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const question = await readQuestion(WEDDING)
    pages.trouble("locked")
    const refused = await pages.post(WEDDING, question)
    assert.equal(refused.response.status, 503)
    assert.match(
      readText(readDialog(refused.page)),
      /\|Smazat se nepovedlo, databázi používá jiný program\.\|Zkusit znovu\|/
    )
    pages.trouble(undefined)
    const wayBack = await remove(WEDDING)
    pages.trouble("locked")
    const { page } = await restore(wayBack)
    assert.match(page, /Vrátit se nepovedlo, databázi používá jiný program\./)
    assert.equal(readWayBack(page), wayBack)
    assert.match(page, /event-link-svatba-novotnych/)
  })

  it("answers an event and a person nobody knows", async () => {
    for (const [path, title] of [
      ["/persons/delete-event/josef-novotny/nobody", "Událost neexistuje"],
      ["/persons/delete-event/nobody/svatba-novotnych", "Osoba neexistuje"],
    ] as const) {
      const { page, response } = await pages.get(path)
      assert.equal(response.status, 404)
      assert.match(page, new RegExp(title))
    }
    const { page } = await restore(
      "/persons/restore-event/josef-novotny/nobody"
    )
    assert.match(page, /Smazání už nejde vrátit\./)
  })
})