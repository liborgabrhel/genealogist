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

describe("deleting a relationship", () => {
  let pages: OpenPages

  beforeEach(async () => {
    pages = await openPages()
  })

  afterEach(() => pages.close())

  /** The address of the question, from the overview of the person. */
  async function findQuestion(personId: string, relative: string, view = "") {
    const { page } = await pages.get(
      `/persons/relationships/${personId}${view}`
    )
    return findLink(page, `Smazat vztah: ${relative}`)!
  }

  async function ask(personId: string, relative: string) {
    const { page } = await pages.get(await findQuestion(personId, relative))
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
    /action="(\/persons\/restore-relationship\/[^"]+)"/.exec(page)?.[1]

  /** Writes a relationship to the person by the form. */
  async function add(personId: string, fields: Record<string, string>) {
    const path = `/persons/add-relationship/${personId}`
    const { page, response } = await pages.post(path, fields)
    assert.equal(response.status, 303, readText(readDialog(page)))
  }

  it("asks first, over the overview, and says what stays", async () => {
    const relative = "Josef Novotný, otec"
    const path = await findQuestion("anna-novakova", relative, VIEW)
    const { page, response } = await pages.get(path)
    assert.equal(response.status, 200)
    assert.match(page, /<h1[^>]*>Vztahy<\/h1>/)
    const dialog = readDialog(page)
    assert.match(
      dialog,
      /data-dialog-close[^>]*href="\/persons\/relationships\/anna-novakova\?search=novot&sort=birth"/
    )
    const text = readText(dialog)
    assert.match(text, /^\|Smazat vztah\?\|Zapsaný vztah\|Josef Novotný\|/)
    assert.match(text, /\|otec osoby Anna Nováková\|/)
    assert.match(text, /\|dcera osoby Josef Novotný\|/)
    assert.match(text, /\|Obě osoby v archivu zůstanou\.\|Po smazání se/)
    // The other parent makes the same siblings, so nothing else changes.
    assert.ok(!text.includes("Co se ještě změní"))
  })

  it("says what changes with it", async () => {
    assert.match(
      await ask("alois-maly", "František Malý, bratr"),
      /zůstanou\. Archiv je dál ukáže jako sourozence, protože mají společného rodiče\.\|Co se ještě změní\|Smaže se i poznámka:\|Zapsáno dřív, než se našla matrika s matkou\.\|/
    )
    assert.match(
      await ask("zdenek-hajek", "Vilém Kučera, otec"),
      /Zapsaný zůstane i druhý vztah: Vilém Kučera, nevlastní otec osoby Zdeněk Hájek\./
    )
    // František has the mother alone, so without her he has no siblings from the parents.
    assert.match(
      await ask("anna-mala", "František Malý, syn"),
      /\|V přehledu vztahů osoby František Malý:\|mezi sourozenci už nebude 1 osoba:\|Rozálie Malá\|Nikdo z archivu nezmizí\.\|/
    )
  })

  it("deletes both sides and brings them back to the same overview", async () => {
    const overview = `/persons/relationships/helena-novotna${VIEW}`
    const path = await findQuestion(
      "helena-novotna",
      "Zdeněk Hájek, partner",
      VIEW
    )
    const question = await readQuestion(path)
    const deleted = await pages.post(path, question)
    assert.equal(deleted.location, overview)
    const after = await pages.follow(deleted.response)
    assert.match(
      after,
      /Smazáno — vztah: Zdeněk Hájek, partner osoby Helena Novotná/
    )
    assert.equal(findLink(after, "Zdeněk Hájek"), undefined)
    const other = await pages.get("/persons/relationships/zdenek-hajek")
    assert.equal(findLink(other.page, "Helena Novotná"), undefined)
    // Nobody is deleted with it.
    assert.equal(
      (await pages.get("/persons/zdenek-hajek")).response.status,
      200
    )

    // Sent again, it answers with the same way back.
    const again = await pages.post(path, question)
    const wayBack = readWayBack(after)!
    assert.equal(readWayBack(await pages.follow(again.response)), wayBack)

    for (let press = 0; press < 2; press++) {
      const restored = await pages.post(wayBack)
      assert.equal(restored.location, overview)
      const page = await pages.follow(restored.response)
      assert.match(
        page,
        /Vráceno — vztah: Zdeněk Hájek, partner osoby Helena Novotná/
      )
      assert.match(page, /Žili spolu v Sedleci/)
    }
  })

  it("asks again when the relationship is another one by now", async () => {
    const path = await findQuestion("anna-novakova", "Jiří Novák, manžel")
    const question = await readQuestion(path)
    const change = { role: "partner", partnership: "ex-spouse" }
    for (const [fields, expected] of [
      [change, /\|bývalý manžel osoby Anna Nováková\|/],
      // A note written meanwhile would go unseen.
      [{ ...change, note: "Podle matriky." }, /Smaže se i poznámka:\|Podle/],
    ] as const) {
      await pages.post(path.replace("delete-", "edit-"), fields)
      const { page, response } = await pages.post(path, question)
      assert.equal(response.status, 409)
      assert.match(readText(readDialog(page)), expected)
    }
    assert.equal((await confirm(path)).response.status, 303)
  })

  it("does not bring back what would close a circle, until it is corrected", async () => {
    const relative = "Vilém Kučera, otec"
    const stepPath = await findQuestion(
      "zdenek-hajek",
      `Vilém Kučera, nevlastní otec`
    )
    await confirm(stepPath)
    const path = await findQuestion("zdenek-hajek", relative)
    const deleted = await confirm(path)
    const wayBack = readWayBack(await pages.follow(deleted.response))!
    const child = { role: "child", relative: "vilem-kucera" }
    const { page } = await pages.post(
      "/persons/add-relationship/zdenek-hajek",
      child
    )
    const confirmations = [
      ...page.matchAll(/name="confirmedWarning" value="(.*?)"(?: |\/?>)/g),
    ].map(([, key]) => key!)
    await pages.post("/persons/add-relationship/zdenek-hajek", {
      ...child,
      confirmedWarning: confirmations,
    })

    const refused = await pages.follow((await pages.post(wayBack)).response)
    assert.match(
      refused,
      /Vztah se nevrátil: Vilém Kučera, otec osoby Zdeněk Hájek\. Kvůli vztahům, které mezitím přibyly, by byl někdo sám sobě předkem\./
    )
    assert.match(refused, /Nech tuhle stránku otevřenou\./)
    assert.equal(readWayBack(refused), wayBack)

    const wrong = await findQuestion("zdenek-hajek", "Vilém Kučera, syn")
    await confirm(wrong)
    assert.match(
      await pages.follow((await pages.post(wayBack)).response),
      /Vráceno — vztah: Vilém Kučera, otec osoby Zdeněk Hájek/
    )
  })

  it("says why else it did not come back", async () => {
    const path = await findQuestion("anna-novakova", "Jiří Novák, manžel")
    const deleted = await confirm(path)
    const wayBack = readWayBack(await pages.follow(deleted.response))!
    const restore = async () =>
      pages.follow((await pages.post(wayBack)).response)

    await add("anna-novakova", {
      role: "partner",
      partnership: "ex-spouse",
      relative: "jiri-novak",
    })
    assert.match(
      await restore(),
      /Vztah se nevrátil\. Tyhle dvě osoby už mají v archivu jiný vztah partnerů: Jiří Novák, bývalý manžel osoby Anna Nováková\./
    )

    const other = await findQuestion(
      "anna-novakova",
      "Jiří Novák, bývalý manžel"
    )
    await confirm(other)
    await add("anna-novakova", {
      role: "partner",
      partnership: "spouse",
      relative: "jiri-novak",
    })
    assert.match(
      await restore(),
      /Tenhle vztah už je v archivu znovu zapsaný: Jiří Novák, manžel osoby Anna Nováková\./
    )

    await pages.post("/persons/delete-person/jiri-novak")
    assert.match(
      await restore(),
      /Vztah se nevrátil\. Osoba Jiří Novák už v archivu není\./
    )
    // Without the person there is no overview to go back to.
    await pages.post("/persons/delete-person/anna-novakova")
    const { location, response } = await pages.post(wayBack)
    assert.equal(location, "/persons")
    assert.match(
      await pages.follow(response),
      /Vztah se nevrátil\. Osoby .* už v archivu nejsou\./
    )
  })

  it("offers another try when the database is locked", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const path = await findQuestion("anna-novakova", "Jiří Novák, manžel")
    const question = await readQuestion(path)
    pages.trouble("locked")
    const refused = await pages.post(path, question)
    assert.equal(refused.response.status, 503)
    assert.match(
      readText(readDialog(refused.page)),
      /\|Smazat se nepovedlo, databázi používá jiný program\.\|Zkusit znovu\|/
    )

    pages.trouble(undefined)
    const deleted = await pages.post(path, question)
    const wayBack = readWayBack(await pages.follow(deleted.response))!
    pages.trouble("locked")
    const page = await pages.follow((await pages.post(wayBack)).response)
    assert.match(page, /Vrátit se nepovedlo, databázi používá jiný program\./)
    assert.equal(readWayBack(page), wayBack)
    // Whose name gets the focus once the next try succeeds.
    assert.ok(page.includes(`relationship-${path.split("/").at(-1)}`))
  })

  it("says when there is nothing to delete or to bring back", async () => {
    const path = "/persons/delete-relationship/nothing"
    for (const { page, response } of [
      await pages.get(path),
      await pages.post(path, { version: "2020-01-01T00:00:00.000Z" }),
    ]) {
      assert.equal(response.status, 404)
      assert.match(page, /Vztah neexistuje/)
    }
    const late = await pages.post(
      "/persons/restore-relationship/anna-novakova/nothing"
    )
    assert.equal(late.location, "/persons/relationships/anna-novakova")
    assert.match(await pages.follow(late.response), /Smazání už nejde vrátit\./)
  })
})