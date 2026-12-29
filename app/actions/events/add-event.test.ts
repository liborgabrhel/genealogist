import * as assert from "remix/assert"
import { afterEach, describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakePerson,
} from "../../fake/fake-archive.ts"
import { createLargeArchive } from "../../fake/large-archive.ts"
import {
  findLink,
  openPages,
  type OpenPages,
  readDialog,
  readText,
} from "../../fake/open-pages.server.ts"

const person = (key: string, firstName: string): FakePerson => ({
  key,
  firstName,
  isAlive: true,
  lastName: "Zkušební",
  parents: [],
})

const ARCHIVE: FakeArchive = {
  ...EMPTY_ARCHIVE,
  events: [
    { date: "1900", key: "krest", persons: ["jana"], type: "Křest" },
    { date: "1950", key: "sraz", persons: ["karel"], type: "Sraz" },
  ],
  persons: [person("jana", "Jana"), person("karel", "Karel")],
}

const FORM = "/events/add-event"

const WEDDING = {
  date: "1923",
  owners: ["jana", "karel"],
  place: "Zkušební Lhota",
  type: "Sňatek",
}

describe("writing an event beside the others", () => {
  let pages: OpenPages | undefined

  afterEach(() => {
    pages?.close()
    pages = undefined
  })

  const open = async (archive = ARCHIVE) => {
    pages = await openPages(archive)
    return pages
  }

  const readForm = (page: string) =>
    /<section[^>]* data-form-beside="".*?<\/section>/s.exec(page)?.[0] ?? ""

  const readStrip = (page: string) =>
    readText(
      / data-saved-strip="".*?<\/ul>/s.exec(page)?.[0].replace(/^[^>]*>/, "") ??
        ""
    )

  const readValue = (form: string, name: string) =>
    / value="([^"]*)"/.exec(
      new RegExp(`<input[^>]* name="${name}"[^>]*>`).exec(form)?.[0] ?? ""
    )?.[1] ?? ""

  const countChosen = (form: string) =>
    form.match(/<option[^>]* selected[^>]*>/g)?.length ?? 0

  /** Saves an event and opens the form it leads to. */
  async function save(
    fields: Record<string, string | string[]> = WEDDING,
    path = FORM
  ) {
    const { page, response } = await pages!.post(path, fields)
    assert.equal(response.status, 303, page)
    const location = response.headers.get("Location")!
    return {
      after: new URL(location, "http://localhost").searchParams.get("after")!,
      location,
      page: await pages!.follow(response),
    }
  }

  it("opens from the page with the filter it has, and closes to it", async () => {
    const { get } = await open()
    const { page } = await get("/events?layout=list&toYear=1920")
    const href = findLink(page, "Přidat událost")!
    assert.equal(href, `${FORM}?toYear=1920&layout=list`)

    const form = readForm((await get(href)).page)
    assert.match(form, /<h2[^>]*>Přidat událost<\/h2>/)
    assert.equal(findLink(form, "Zrušit"), "/events?toYear=1920&layout=list")
  })

  it("comes before the events, which keep all their controls", async () => {
    const { get } = await open()
    const { page } = await get(FORM)
    const filter = page.indexOf('role="search"')
    assert.ok(page.indexOf("data-form-beside") < filter)
    assert.doesNotMatch(page, /<main[^>]* inert/)
    assert.match(
      page,
      new RegExp(`<form[^>]* action="${FORM}"[^>]*role="search"`)
    )
    assert.equal(findLink(page, "Seznam"), `${FORM}?layout=list`)
    assert.match(page, /href="\/events\/edit-event\/krest\?from=events-form"/)
  })

  it("saves the event and stays open with the type and the place", async () => {
    await open()
    const { after, location, page } = await save()
    assert.equal(location, `${FORM}?after=${after}`)

    const form = readForm(page)
    assert.equal(readValue(form, "type"), "Sňatek")
    assert.equal(readValue(form, "place"), "Zkušební Lhota")
    assert.equal(readValue(form, "date"), "")
    assert.equal(countChosen(form), 0)
    assert.equal(findLink(form, "Zavřít"), "/events")
    assert.equal(
      readStrip(page),
      "|Uloženo — Sňatek: Jana Zkušební, Karel Zkušební|Vyplněné zůstaly typ a místo.|Událost je na téhle straně.|Ukázat událost|V archivu spolu zatím nemají zapsané manželství.|Přidat manželství|"
    )
    // The form says it, so the app does not say it again.
    assert.doesNotMatch(page, / data-message=/)
    assert.match(page, /<li[^>]* data-is-new=""/)
    assert.equal(readText(page).split("naposledy přidáno").length, 2)
  })

  it("says that only the type is kept when the event has no place", async () => {
    await open()
    const { page } = await save({ owners: "jana", type: "Křest" })
    assert.match(readStrip(page), /\|Vyplněný zůstal jen typ\.\|/)
  })

  it("leads to the event on another page and out of the filter", async () => {
    const archive = createLargeArchive()
    const { get } = await open(archive)
    const id = archive.persons[0]!.key
    const { after, page } = await save({ owners: id, type: "Křest" })
    const [, last] = /Událost je na straně (\d+) z \1\./.exec(readStrip(page))!
    const shown = await get(
      `${FORM}?page=${last}&event=${after}&after=${after}`
    )
    assert.match(
      shown.page,
      new RegExp(`<a[^>]* autofocus[^>]* id="event-link-${after}"`)
    )
    assert.match(readStrip(shown.page), /\|Událost je na téhle straně\.\|/)

    const filtered = await get(`${FORM}?toYear=1800&after=${after}`)
    assert.match(
      readStrip(filtered.page),
      /\|Událost neodpovídá filtru\.\|Zrušit filtr a ukázat událost\|/
    )
  })

  it("keeps what is typed when the page around it is drawn again", async () => {
    const { get, post } = await open()
    const keeps = / data-rmx-preserve-dom=""/
    const { page } = await get(`${FORM}?toYear=1920`)
    assert.match(readForm(page), keeps)
    // The answer to the form itself is what it has to show.
    const { page: returned, response } = await post(FORM, {
      place: "Zkušební Lhota",
      related: "karel",
      type: "",
    })
    assert.equal(response.status, 400)
    const form = readForm(returned)
    assert.doesNotMatch(form, keeps)
    assert.match(form, / data-is-returned=""/)
    assert.match(form, /Vyplň typ události\./)
    assert.equal(readValue(form, "place"), "Zkušební Lhota")
    assert.equal(countChosen(form), 1)
  })

  it("asks for the focus once it is open, and not on another page", async () => {
    const { get } = await open()
    const opened = readForm((await get(FORM)).page)
    assert.match(opened, /<input(?=[^>]* autofocus)[^>]* name="type"/)
    const { after, page } = await save()
    assert.match(readForm(page), /<input(?=[^>]* autofocus)[^>]* name="date"/)
    for (const path of [
      `${FORM}?event=krest&after=${after}`,
      `/events/edit-event/krest?from=events-form&after=${after}`,
    ]) {
      const form = readForm((await get(path)).page)
      assert.notEqual(form, "")
      assert.doesNotMatch(form, /<input[^>]* autofocus/)
    }
  })

  it("saves a form that is sent twice once", async () => {
    const { get, post } = await open()
    const { page } = await get(FORM)
    const [, name, key] =
      /<input type="hidden" name="([^"]+)" value="([^"]+)"/.exec(
        readForm(page)
      )!
    const fields = { ...WEDDING, [name!]: key! }
    const first = await post(FORM, fields)
    const second = await post(FORM, fields)
    assert.equal(second.location, first.location)
    assert.match(readText((await get("/events")).page), /\|3\|? ?událost/)
  })

  it("does not draw the form it has saved over again", async () => {
    const { get, post } = await open()
    const { response } = await post(FORM, WEDDING)
    const cookie = response.headers.get("Set-Cookie")!.split(";")[0]!
    const old = await get(FORM, { Cookie: cookie })
    assert.equal(old.response.status, 303)
    assert.equal(old.location, response.headers.get("Location"))
  })

  it("leads to the marriage of a wedding and back to the open form", async () => {
    const { get, post } = await open()
    const { after, page } = await save(WEDDING, `${FORM}?layout=list`)
    const href = findLink(page, "Přidat manželství")!
    assert.match(href, /\?from=events-form&layout=list&after=/)

    const { page: dialog } = await get(href)
    assert.notEqual(readForm(dialog), "")
    const back = `${FORM}?layout=list&after=${after}`
    assert.equal(findLink(readDialog(dialog), "Zrušit"), back)

    const saved = await post(href, {
      partnership: "spouse",
      relative: new URL(href, "http://localhost").searchParams.get("with")!,
      role: "partner",
    })
    assert.equal(saved.response.status, 303, saved.page)
    assert.equal(saved.location, back)
    assert.doesNotMatch(
      readStrip(await pages!.follow(saved.response)),
      /manželství/
    )
  })

  it("comes back after a correction and a deletion of an event beside it", async () => {
    const { get, post } = await open()
    const { after } = await save()
    const search = `?from=events-form&after=${after}`
    const back = `${FORM}?after=${after}`
    const { page } = await get(`/events/edit-event/krest${search}`)
    assert.equal(findLink(readDialog(page), "Zrušit"), back)

    const corrected = await post(`/events/edit-event/krest${search}`, {
      date: "1901",
      owners: "jana",
      type: "Křest",
    })
    assert.equal(corrected.location, back)
    // The mark stays with the event the form has written.
    const shown = await pages!.follow(corrected.response)
    assert.match(
      shown,
      new RegExp(`data-is-new=""[^>]*data-rmx-key="${after}"`)
    )

    const question = `/events/delete-event/${after}${search}`
    const [, version] = /name="version" value="([^"]+)"/.exec(
      (await get(question)).page
    )!
    const deleted = await post(question, { version: version! })
    assert.equal(deleted.location, back)
    const rest = await pages!.follow(deleted.response)
    assert.notEqual(readForm(rest), "")
    assert.equal(readStrip(rest), "")
    assert.equal(findLink(readForm(rest), "Zrušit"), "/events")
  })

  it("stays open when the record of a dialog over it is gone", async () => {
    const { get } = await open()
    const { after } = await save()
    for (const [path, title] of [
      ["/events/edit-event/nobody", "Událost neexistuje"],
      ["/events/delete-event/nobody", "Událost neexistuje"],
      ["/persons/add-relationship/nobody", "Osoba neexistuje"],
    ]) {
      const search = `layout=list&after=${after}`
      const { location, response } = await get(
        `${path}?from=events-form&${search}`
      )
      assert.equal(location, `${FORM}?${search}`, path)
      const page = await pages!.follow(response)
      assert.match(readText(page), new RegExp(`${title}\\|Záznam nobody byl`))
      assert.match(readForm(page), / data-rmx-preserve-dom=""/)
    }
  })

  it("comes back when the database refuses the event", async () => {
    const { post, trouble } = await open()
    trouble("locked")
    const { page, response } = await post(FORM, WEDDING)
    assert.equal(response.status, 503)
    assert.match(readText(readForm(page)), /Zkusit znovu/)
    assert.equal(readValue(readForm(page), "date"), "1923")
  })

  it("leads an archive without events to the first one", async () => {
    const { get } = await open({ ...ARCHIVE, events: [] })
    const { page } = await get("/events")
    assert.match(
      readText(page),
      /\|Zatím tu nejsou žádné události\|Stačí typ a jedna osoba\.\|Přidat událost\|/
    )
    assert.equal(findLink(page, "Přidat událost"), FORM)

    const opened = await get(FORM)
    assert.equal(findLink(opened.page, "Přidat událost"), undefined)
    assert.match(readText(opened.page), /Zatím tu nejsou žádné události/)
    const { page: saved } = await save()
    assert.doesNotMatch(readText(saved), /Zatím tu nejsou/)
    assert.match(saved, /naposledy přidáno/)
  })

  it("has nobody to write about in an archive without persons", async () => {
    const { get } = await open(EMPTY_ARCHIVE)
    const { location } = await get(FORM)
    assert.equal(location, "/events")
  })
})