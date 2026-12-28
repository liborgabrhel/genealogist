import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const PATH = "/persons/add-relationship/anna-novakova"

/** The notice that the browser goes to by itself, without a script too. */
const FOCUSED_NOTICE =
  /<div(?=[^>]* autofocus)(?=[^>]* data-form-notice)(?=[^>]* tabindex="-1")[^>]*>/

describe("adding a relationship", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  async function request(path: string, fields?: Record<string, string>) {
    const response = await app.fetch(
      new Request(new URL(path, ORIGIN), {
        body: fields && new URLSearchParams(fields),
        headers: { Accept: "text/html", Origin: ORIGIN },
        method: fields ? "POST" : "GET",
      })
    )
    const page = (await response.text())
      .replaceAll("&amp;", "&")
      .replaceAll("\u00A0", " ")
    return { page, response }
  }

  const readMessage = (response: Response) =>
    decodeURIComponent(response.headers.get("Set-Cookie") ?? "").replaceAll(
      "\u00A0",
      " "
    )

  const readChosen = (page: string) =>
    [
      ...page.matchAll(
        /<(?:input|option)(?=[^>]* (?:checked|selected))[^>]*>/g
      ),
    ].map(([tag]) => / value="([^"]*)"/.exec(tag)?.[1])

  /** Where every way out of the dialog leads. */
  const readWayOut = (page: string) =>
    /data-dialog-close[^>]*href="([^"]+)"/.exec(page)?.[1]

  /** What the form says about its refusal, above the first question. */
  const readNotice = (page: string) => {
    const form = page.slice(page.indexOf("<dialog"))
    return form.slice(form.indexOf("<form"), form.indexOf('name="role"'))
  }

  const readConfirmations = (page: string) =>
    [...page.matchAll(/<input[^>]* name="confirmedWarning"[^>]*>/g)].map(
      ([tag]) => / value="([^"]*)"/.exec(tag)![1]!.replaceAll("&quot;", '"')
    )

  it("opens with nothing chosen, over the list it came from", async () => {
    const view = "?search=novak&sort=birth&from=list"
    const { page, response } = await request(PATH + view)

    assert.equal(response.status, 200)
    assert.match(page, /Kým je druhá osoba pro osobu Anna Nováková\?/)
    assert.deepEqual(readChosen(page).filter(Boolean), [])
    assert.ok(page.includes(`action="${PATH}${view}"`))
    assert.ok(!page.includes('href="/persons/terezie-novotna'))
    assert.ok(
      page.includes(`href="/persons/add-relationship/eva-novakova${view}"`)
    )
    assert.equal(readWayOut(page), "/persons?search=novak&sort=birth")

    const refused = await request(PATH + view, { role: "parent" })
    assert.equal(refused.response.status, 400)
    assert.ok(refused.page.includes(`action="${PATH}${view}"`))
    assert.equal(readWayOut(refused.page), "/persons?search=novak&sort=birth")
  })

  it("leads back to the page of the person when it came from there", async () => {
    const view = "?search=novak&sort=birth"
    const back = `/persons/anna-novakova${view}`
    const { page } = await request(PATH + view)
    assert.match(page, /<h1[^>]*>Anna Nováková<\/h1>/)
    assert.equal(readWayOut(page), back)

    const refused = await request(PATH + view, { role: "parent" })
    assert.equal(refused.response.status, 400)
    assert.equal(readWayOut(refused.page), back)

    const { response } = await request(PATH + view, {
      role: "sibling",
      relative: "vaclav-dvorak",
    })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), back)
  })

  it("leads back to the overview of the relationships when it came from there", async () => {
    const view = "?search=novak&from=relationships"
    const back = "/persons/relationships/anna-novakova?search=novak"
    const { page } = await request(PATH + view)
    assert.match(page, /<h1[^>]*>Vztahy<\/h1>/)
    assert.equal(readWayOut(page), back)

    // What the archive has already is corrected there, whichever way the form was reached.
    for (const path of [PATH + view, `${PATH}?search=novak`]) {
      for (const [role, relative] of [
        ["parent", "josef-novotny"],
        ["child", "josef-novotny"],
      ] as const) {
        const refused = await request(path, { role, relative })
        assert.equal(refused.response.status, 400)
        assert.ok(readNotice(refused.page).includes(`href="${back}"`), role)
      }
    }

    const { response } = await request(PATH + view, {
      role: "sibling",
      relative: "vaclav-dvorak",
    })
    assert.equal(response.headers.get("Location"), back)
  })

  it("saves both sides and says what it saved, in the same list", async () => {
    const path = "/persons/add-relationship/jiri-novak?search=novak&from=list"
    const { response } = await request(path, {
      role: "parent",
      relative: "antonin-hajek",
      note: "Zkouška",
    })

    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), "/persons?search=novak")
    assert.match(
      readMessage(response),
      /Uloženo — Antonín Hájek, otec osoby Jiří Novák"/
    )
    const { page } = await request("/persons/add-relationship/antonin-hajek")
    const omitted = /"child":\[([^\]]*)\]/.exec(page.replaceAll("&quot;", '"'))
    assert.ok(omitted?.[1]?.includes("jiri-novak"))
  })

  it("says what follows from it, and where to correct it", async () => {
    const path = "/persons/add-relationship/eva-novakova?search=novak"
    const { response } = await request(path, {
      role: "partner",
      partnership: "ex-spouse",
      relative: "karel-hajek",
    })

    assert.equal(response.status, 303)
    const message = readMessage(response)
    assert.match(message, /připojená společná událost Sňatek\./)
    assert.match(
      message,
      /Osoba Karel Hájek je označená jako žijící, narození 1902\./
    )
    const cookie = response.headers.get("Set-Cookie")!.split(";")[0]!
    const list = await app.fetch(
      new Request(new URL("/persons", ORIGIN), {
        headers: { Accept: "text/html", Cookie: cookie },
      })
    )
    const page = (await list.text()).replaceAll("&amp;", "&")
    assert.match(
      page,
      /<a aria-label="Upravit osobu: Karel Hájek"[^>]* href="\/persons\/edit-person\/karel-hajek\?search=novak"/
    )
    assert.match(
      page,
      /<a aria-label="Přidat sňatek: Karel Hájek, Eva Nováková"[^>]* href="\/persons\/add-event\/eva-novakova\?search=novak&type=marriage&with=karel-hajek"/
    )
  })

  it("asks before it saves what is unlikely, and lets go of nothing", async () => {
    const fields = {
      role: "parent",
      relative: "josef-z-prahy",
      note: "Zkouška",
    }
    const { page, response } = await request(PATH, fields)

    assert.equal(response.status, 400)
    assert.match(page, /Vztah ještě není uložený\. Zkontroluj ho\./)
    assert.match(page, /Podle dat narození je rodič mladší než dítě/)
    assert.match(page, /Dítě už má zapsané dva rodiče/)
    assert.match(page, /Uložit i tak/)
    assert.match(page, FOCUSED_NOTICE)
    assert.ok(readChosen(page).includes("josef-z-prahy"))
    assert.match(page, />Zkouška<\/textarea>/)

    const body = new URLSearchParams(fields)
    for (const key of readConfirmations(page)) {
      body.append("confirmedWarning", key)
    }
    assert.equal(body.getAll("confirmedWarning").length, 2)
    const confirmed = await app.fetch(
      new Request(new URL(PATH, ORIGIN), {
        body,
        headers: { Accept: "text/html", Origin: ORIGIN },
        method: "POST",
      })
    )
    assert.equal(confirmed.status, 303)
    assert.match(readMessage(confirmed), /Josef Novotný, otec osoby Anna/)
  })

  it("saves a third parent, or the child of one, as a step-relative instead", async () => {
    const asParent = await request(PATH, {
      role: "parent",
      relative: "josef-z-prahy",
      saveAsStep: "yes",
    })
    assert.equal(asParent.response.status, 303)
    assert.match(readMessage(asParent.response), /nevlastní otec osoby Anna/)

    // Who is a step-parent already is not offered to be one again.
    const { page } = await request(PATH, {
      role: "parent",
      relative: "josef-z-prahy",
    })
    assert.match(page, /Dalšího rodiče můžeš přidat, třeba po adopci\./)
    assert.doesNotMatch(page, /name="saveAsStep"/)

    const path = "/persons/add-relationship/karel-hajek"
    const child = { role: "child", relative: "anna-novakova" }
    assert.match(
      (await request(path, child)).page,
      /Uložit jako nevlastní dítě/
    )
    const asChild = await request(path, { ...child, saveAsStep: "yes" })
    assert.match(readMessage(asChild.response), /nevlastní dcera osoby Karel/)
  })

  it("asks for what is missing and keeps the rest", async () => {
    const { page, response } = await request(PATH, {
      role: "partner",
      relative: "",
      note: "Zkouška",
    })

    assert.equal(response.status, 400)
    assert.match(page, /<div>Vyber, o jaký vztah jde\./)
    assert.match(page, /<div>Vyber druhou osobu\./)
    assert.ok(readChosen(page).includes("partner"))
    assert.match(page, />Zkouška<\/textarea>/)
  })

  it("refuses somebody who cannot be that, and lets go of them", async () => {
    for (const [role, relative, reason] of [
      [
        "parent",
        "josef-novotny",
        "Vztah se neuložil, v archivu už je: Josef Novotný, otec osoby Anna Nováková. Vyber jinou osobu, nebo změň volbu „Rodič“",
      ],
      [
        "sibling",
        "ludmila-novotna",
        "Ludmila Novotná a Anna Nováková už mají v archivu společného rodiče.",
      ],
      [
        "partner",
        "jiri-novak",
        "V archivu už je jiný vztah partnerů: Jiří Novák, manžel osoby Anna Nováková.",
      ],
      [
        "step-parent",
        "anna-novakova",
        "Osoba Anna Nováková nemůže mít vztah sama k sobě.",
      ],
    ] as const) {
      const { page, response } = await request(PATH, {
        role,
        partnership: "ex-spouse",
        relative,
      })

      assert.equal(response.status, 400, role)
      assert.ok(page.includes(reason), role)
      assert.ok(readChosen(page).includes(role))
      assert.ok(!readChosen(page).includes(relative))
    }
  })

  it("shows the line that would lead back to its start", async () => {
    const readLine = (page: string) => {
      const dialog = page.slice(page.indexOf("<dialog"))
      const list = /<ol[^>]*>(.*?)<\/ol>/s.exec(dialog)?.[1] ?? ""
      return [...list.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, item]) =>
        item!
          .replaceAll(/<[^>]*>/g, " ")
          .replaceAll(/\s+/g, " ")
          .trim()
      )
    }
    const ancestor = await request(
      PATH.replace("anna-novakova", "josef-novotny"),
      {
        role: "parent",
        relative: "eva-novakova",
      }
    )
    assert.equal(ancestor.response.status, 400)
    assert.match(ancestor.page, /Někdo by byl sám sobě předkem\./)
    assert.match(ancestor.page, FOCUSED_NOTICE)
    assert.match(
      ancestor.page,
      /Eva Nováková je v archivu potomkem osoby Josef Novotný, a nemůže tedy být i jejím rodičem\./
    )
    const line = readLine(ancestor.page)
    assert.equal(line.length, 3)
    assert.match(line[0]!, /^Josef Novotný /)
    assert.match(line[1]!, /^Anna Nováková .* dcera$/)
    assert.match(line[2]!, /^Eva Nováková .* dcera vybraná osoba$/)
    assert.ok(!readChosen(ancestor.page).includes("eva-novakova"))

    const descendant = await request(PATH, {
      role: "child",
      relative: "josef-novotny",
    })
    assert.match(descendant.page, /předkem osoby Anna Nováková, .* dítětem\./)
    assert.match(readLine(descendant.page)[0]!, /vybraná osoba$/)
  })

  it("says when the other person is gone, or the person", async () => {
    const gone = await request(PATH, { role: "parent", relative: "nobody" })
    assert.equal(gone.response.status, 400)
    assert.match(
      gone.page,
      /Vztah se neuložil\. Vybraná osoba už v archivu není\./
    )
    assert.match(gone.page, /<div>Vyber druhou osobu\./)

    const path = "/persons/add-relationship/nobody"
    const fields = { role: "parent", relative: "petr-novak" }
    assert.equal((await request(path)).response.status, 404)
    assert.equal((await request(path, fields)).response.status, 404)
  })

  it("keeps the form when the database refuses it", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    app.trouble("locked")
    const { page, response } = await request(PATH, {
      role: "parent",
      relative: "vilem-kucera",
      note: "Zkouška",
      confirmedWarning: "a key",
    })

    assert.equal(response.status, 503)
    assert.deepEqual(readConfirmations(page), ["a key"])
    assert.match(page, /databázi používá jiný program.*Zkusit znovu/s)
    assert.ok(readChosen(page).includes("vilem-kucera"))
    assert.match(page, />Zkouška<\/textarea>/)
  })
})