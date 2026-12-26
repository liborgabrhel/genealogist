import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { type FakeArchive } from "../../fake/fake-archive.ts"
import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const PATH = "/persons/add-relationship/jiri-novak"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The app at a page, the form of a relationship to Jiří Novák unless told otherwise. */
async function openApp(
  testContext: TestContext,
  { archive = NOVOTNY_FAMILY, path = PATH, hasScript = true, width = 1000 } = {}
) {
  const app = await createFakeGenealogist(archive as FakeArchive, "test")
  testContext.after(() => app.close())
  const server = await createTestServer(app.fetch)
  const served = await testContext.serve(server)
  let page = served
  if (!hasScript) {
    const context = await served
      .context()
      .browser()!
      .newContext({ baseURL: server.baseUrl, javaScriptEnabled: false })
    testContext.after(() => context.close())
    page = await context.newPage()
  }
  await page.setViewportSize({ width, height: 900 })
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const getRole = (page: Page, value: string) =>
  page.locator(`[name="role"][value="${value}"]`)
const getSearch = (page: Page) =>
  page.getByRole("combobox", { name: "Druhá osoba" })
const getSwitch = (page: Page) =>
  page.getByRole("switch", { name: "Nová osoba" })
const getText = (page: Page, name: string) => page.locator(`[name="${name}"]`)
const getActive = (page: Page) =>
  page.locator("[popover]:popover-open [data-is-active]")

const readPreview = async (page: Page) => {
  const lines = await page
    .getByRole("group", { name: "Co se uloží" })
    .getByRole("listitem")
    .allInnerTexts()
  return lines.map((line) => line.replaceAll(/\s+/g, " "))
}

const waitForFocus = (page: Page, selector: string) =>
  page.waitForFunction(
    (expected) => document.activeElement?.matches(expected),
    selector
  )

const save = (page: Page) =>
  page.getByRole("button", { name: "Uložit", exact: true }).click()

describe("a new person in the form of a relationship", () => {
  it("takes over the name nobody was found by, and is saved with the relationship", async (testContext) => {
    const page = await openApp(testContext)
    await getRole(page, "parent").check()
    await getSearch(page).fill("františek novák")
    // Nothing else is there to choose, so one Enter is enough.
    await getActive(page).getByText("Přidat osobu „františek novák“").waitFor()
    await getSearch(page).press("Enter")

    await waitForFocus(page, '[name="firstName"]')
    assert.ok(await getSwitch(page).isChecked())
    assert.equal(await getSearch(page).isVisible(), false)
    assert.equal(await getText(page, "firstName").inputValue(), "františek")
    assert.equal(await getText(page, "lastName").inputValue(), "novák")

    await getText(page, "firstName").fill("František")
    await getText(page, "lastName").fill("")
    assert.deepEqual(await readPreview(page), [
      "nová osoba rodič osoby Jiří Novák",
      "Vyplň příjmení nové osoby.",
    ])
    await save(page)
    await waitForFocus(page, '[name="lastName"]')

    await getText(page, "lastName").fill("Novák")
    await page.getByRole("radiogroup").getByText("Muž").click()
    await getText(page, "birth.date").fill("1898")
    await page.getByRole("switch", { name: "Žijící" }).uncheck()
    await getText(page, "death.date").fill("1961")
    const [first, second] = await readPreview(page)
    assert.match(first!, /^František Novák 1898–1961.* nová osoba otec osoby/)
    assert.match(second!, /^Jiří Novák .* syn osoby František Novák$/)

    await save(page)
    await page
      .getByText("Uloženo — nová osoba František Novák, otec osoby Jiří Novák")
      .waitFor()
  })

  it("is the last stop of the arrows, and never the first where a role leaves somebody out", async (testContext) => {
    const page = await openApp(testContext, {
      path: "/persons/add-relationship/anna-novakova",
    })
    await getRole(page, "parent").check()
    await getSearch(page).fill("marie nov")
    await getSearch(page).press("ArrowUp")
    // She is the mother already, and is told of instead of being offered.
    await page
      .locator("[popover]")
      .getByText("Nabídka vynechává už zapsané rodiče")
      .waitFor()
    await getActive(page).getByText("Přidat osobu „marie nov“").waitFor()

    await getSearch(page).fill("marie novo")
    await page.getByText("Přidat osobu „marie novo“").waitFor()
    assert.equal(await getActive(page).count(), 0)
    await getSearch(page).press("Enter")
    assert.equal(await getSwitch(page).isChecked(), false)

    await getSearch(page).fill("vil")
    await getActive(page).getByText("Vilém Kučera").waitFor()
    await getSearch(page).press("ArrowUp")
    await getActive(page).getByText("Přidat osobu „vil“").waitFor()
    await getSearch(page).press("ArrowDown")
    await getActive(page).getByText("Vilém Kučera").waitFor()
  })

  it("is left and taken up again with nothing lost on either side", async (testContext) => {
    const page = await openApp(testContext)
    await getRole(page, "step-parent").check()
    await getSearch(page).fill("vilém")
    await getSearch(page).press("Enter")
    const chosen = page.getByRole("button", { name: /^Odebrat: Vilém/ })
    await chosen.waitFor()

    await getSearch(page).fill("karel malý")
    await getSwitch(page).check()
    await waitForFocus(page, '[role="switch"]')
    assert.equal(await getText(page, "lastName").inputValue(), "malý")
    assert.match((await readPreview(page))[0]!, /^karel malý /)
    await getText(page, "birth.date").fill("1901")

    await getSwitch(page).uncheck()
    await chosen.waitFor()
    assert.equal(await getSearch(page).inputValue(), "")
    assert.match((await readPreview(page))[0]!, /^Vilém Kučera/)
    await getSwitch(page).check()
    assert.equal(await getText(page, "birth.date").inputValue(), "1901")
    assert.match((await readPreview(page))[0]!, /^karel malý 1901–/)

    // The hidden ones stop nothing.
    await getText(page, "lastName").fill("")
    await getSwitch(page).uncheck()
    await save(page)
    await page.getByText("Uloženo — Vilém Kučera, nevlastní otec").waitFor()
  })

  it("is offered to who sends a name half typed", async (testContext) => {
    const page = await openApp(testContext)
    await getRole(page, "parent").check()
    await getSearch(page).fill("františek")
    await getSearch(page).press("Tab")
    await save(page)
    await page
      .getByText("Vyber osobu z nabídky, nebo zapni přepínač „Nová osoba“.")
      .waitFor()
  })

  it("greys a warning when the other person is chosen another way", async (testContext) => {
    const page = await openApp(testContext, {
      path: "/persons/add-relationship/anna-novakova",
    })
    await getRole(page, "parent").check()
    await getSwitch(page).check()
    await getText(page, "lastName").fill("Malá")
    await save(page)
    await page.getByText("Vztah ještě není uložený. Zkontroluj ho.").waitFor()
    assert.ok(await getSwitch(page).isChecked())

    const old = page.getByText("Varování platí pro předchozí výběr.")
    await getSwitch(page).uncheck()
    assert.ok(await old.isVisible())
    await getSwitch(page).check()
    assert.equal(await old.isVisible(), false)
    await page.getByRole("button", { name: "Uložit i tak" }).click()
    await page.getByText("Uloženo — nová osoba Malá").waitFor()
  })

  it("starts from the name of who would close a circle", async (testContext) => {
    const page = await openApp(testContext, {
      path: "/persons/add-relationship/josef-novotny",
    })
    // What was written and left does not come back under another name.
    await getSwitch(page).check()
    await getText(page, "lastName").fill("Zkouška")
    await getText(page, "birth.date").fill("1901")
    await getSwitch(page).uncheck()
    await getRole(page, "parent").check()
    await getSearch(page).fill("b. dvo")
    await getSearch(page).press("Enter")
    // They become a descendant in another window.
    await page.request.post("/persons/add-relationship/anna-novakova", {
      form: { role: "child", relative: "b-dvorak" },
      headers: { Origin: new URL(page.url()).origin },
    })
    await save(page)
    await page
      .getByRole("button", { name: "Přidat jinou osobu jménem B. Dvořák" })
      .click()

    await waitForFocus(page, '[name="firstName"]')
    assert.ok(await getSwitch(page).isChecked())
    assert.equal(await getText(page, "firstName").inputValue(), "B.")
    assert.equal(await getText(page, "lastName").inputValue(), "Dvořák")
    assert.equal(await getText(page, "birth.date").inputValue(), "")
    assert.match((await readPreview(page))[0]!, /^B\. Dvořák .*nová osoba/)

    // The picker is another one by now, and the preview is not.
    await getSwitch(page).uncheck()
    await getSearch(page).fill("jan zkouška")
    await getSwitch(page).check()
    assert.match((await readPreview(page))[0]!, /^jan zkouška /)
    await save(page)
    // They would be a third parent.
    await page.getByRole("button", { name: "Uložit i tak" }).click()
    await page.getByText("Uloženo — nová osoba jan zkouška, rodič").waitFor()
  })

  it("is the whole form when there is nobody to choose", async (testContext) => {
    const page = await openApp(testContext, {
      archive: {
        ...MARRIED_PAIR,
        events: MARRIED_PAIR.events.slice(0, 2),
        persons: MARRIED_PAIR.persons.slice(0, 1),
        relationships: [],
      },
      path: "/persons/add-relationship/adam-kral",
    })
    assert.equal(await getSwitch(page).count(), 0)
    // The kind of a partner is asked for here too.
    await getRole(page, "partner").check()
    await getText(page, "lastName").fill("Králová")
    await save(page)
    await waitForFocus(page, '[name="partnership"]')
    await getRole(page, "child").check()
    await save(page)
    await page.getByText("Uloženo — nová osoba Králová").waitFor()
  })

  it("leaves the heading in sight over the name on a phone", async (testContext) => {
    const page = await openApp(testContext, { width: 390 })
    await page.setViewportSize({ width: 390, height: 480 })
    await getSearch(page).fill("františek novák")
    await getSearch(page).press("Enter")
    await waitForFocus(page, '[name="firstName"]')
    const heading = await page
      .getByRole("heading", { name: "Druhá osoba" })
      .boundingBox()
    const name = await getText(page, "firstName").boundingBox()
    assert.ok(heading!.y >= 0 && name!.y > heading!.y)
    assert.ok(name!.y + name!.height < 480)
  })

  it("works without a script, a warning and a circle included", async (testContext) => {
    const page = await openApp(testContext, {
      hasScript: false,
      path: "/persons/add-relationship/anna-novakova",
    })
    await getRole(page, "child").check()
    await getSwitch(page).check()
    assert.equal(
      await page.locator('select[name="relative"]').isVisible(),
      false
    )
    assert.deepEqual(await readPreview(page), [
      "nová osoba dítě osoby Anna Nováková",
    ])
    await save(page)
    await page
      .getByText("Vyplň příjmení, bez něj osobu nejde uložit.")
      .waitFor()
    await getText(page, "lastName").fill("Nová")
    await getText(page, "birth.date").fill("1920")
    await save(page)
    await page.getByText("Vztah ještě není uložený. Zkontroluj ho.").waitFor()

    await getSwitch(page).uncheck()
    await page.locator('select[name="relative"]').selectOption("josef-novotny")
    await page.getByRole("button", { name: "Uložit" }).last().click()
    await page
      .getByRole("button", { name: "Přidat jinou osobu jménem Josef Novotný" })
      .click()
    assert.equal(await getText(page, "firstName").inputValue(), "Josef")
    await save(page)
    await page.getByText("Uloženo — nová osoba Josef Novotný, dítě").waitFor()
  })
})