import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../../fake/fake-app.server.ts"

const SLOW_ANSWER = 1500

type Page = Awaited<ReturnType<TestContext["serve"]>>

const PERSON = "/persons/anna-novakova"

/** The fake app at a page, the one of Anna Nováková unless told otherwise. */
async function openApp(testContext: TestContext, path = PERSON) {
  const app = await createFakeApp({ nodeEnv: "test", slowAnswer: SLOW_ANSWER })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const chooseTrouble = (page: Page, trouble: string) =>
  page.request.post(`${CONTROLS_PATH}/trouble`, { form: { trouble } })

const getEditLink = (page: Page) =>
  page.getByRole("link", { name: "Upravit osobu" })

/** Opens the form of Anna Nováková from her page and waits until it guards itself. */
async function openAnna(page: Page) {
  await getEditLink(page).click()
  await page.locator("#page-dialog:modal").waitFor()
}

const getQuestion = (page: Page) =>
  page.getByRole("dialog", { name: "Zavřít bez uložení?" })

const waitForPage = (page: Page) =>
  page.locator("#page-dialog").waitFor({ state: "detached" })

const readFocus = (page: Page) =>
  page.evaluate(() => document.activeElement?.textContent?.trim())

const pressBeside = (page: Page) => page.mouse.click(20, 300)

describe("a dialog that is a page", () => {
  it("closes at once when nothing was changed, whichever way", async (testContext) => {
    const page = await openApp(testContext)
    const ways = [
      () => page.keyboard.press("Escape"),
      () => pressBeside(page),
      () => page.getByRole("link", { name: "Zavřít formulář" }).click(),
      () => page.getByRole("link", { name: "Zrušit" }).click(),
      () => page.goBack(),
    ]

    for (const [index, leave] of ways.entries()) {
      await openAnna(page)
      assert.equal(await readFocus(page), "Upravit osobu", `way ${index}`)

      await leave()
      await waitForPage(page)
      await page.waitForFunction(
        () =>
          document.activeElement?.matches("main a") &&
          document.activeElement.textContent === "Upravit osobu"
      )
      assert.equal(new URL(page.url()).pathname, PERSON)
    }
  })

  it("asks before a change is lost, whichever way", async (testContext) => {
    const page = await openApp(testContext)
    const question = getQuestion(page)
    await openAnna(page)
    const note = page.getByRole("textbox", { name: "Poznámka" })
    await note.fill("Zkouška")

    for (const leave of [
      () => page.keyboard.press("Escape"),
      () => pressBeside(page),
      () => page.getByRole("link", { name: "Zavřít formulář" }).click(),
      () => page.getByRole("link", { name: "Zrušit" }).click(),
      () => page.evaluate(() => history.back()),
    ]) {
      await leave()
      await question.waitFor()
      assert.match(
        (await question.textContent()) ?? "",
        /Změny u osoby Anna Nováková se neuloží\./
      )
      assert.equal(await readFocus(page), "Zpět do formuláře")
      await page.keyboard.press("Enter")
      await question.waitFor({ state: "hidden" })
      assert.equal(await note.inputValue(), "Zkouška")
      assert.match(page.url(), /edit-person\/anna-novakova$/)
      // The browser lets a page refuse only one Back for each thing the person does in it.
      await note.press("End")
    }

    // Another Escape is the safe answer, and what was put back is no change.
    await page.keyboard.press("Escape")
    await question.waitFor()
    await page.keyboard.press("Escape")
    await question.waitFor({ state: "hidden" })
    await note.fill(await note.evaluate((node) => node.textContent ?? ""))
    await page.keyboard.press("Escape")
    await waitForPage(page)
  })

  it("keeps the question on top however often Escape is pressed", async (testContext) => {
    const page = await openApp(testContext)
    const question = getQuestion(page)
    await openAnna(page)
    const note = page.getByRole("textbox", { name: "Poznámka" })
    await note.fill("Zkouška")

    // The browser lets the page refuse only the first of them.
    for (const isAsked of [true, false, true]) {
      await page.keyboard.press("Escape")
      await question.waitFor({ state: isAsked ? "visible" : "hidden" })
    }
    await page.getByRole("button", { name: "Zpět do formuláře" }).click()
    await question.waitFor({ state: "hidden" })
    await page.keyboard.type("!")
    assert.equal(await note.inputValue(), "Zkouška!")
    await page.getByRole("link", { name: "Zrušit" }).click()
    await page.getByRole("button", { name: "Zahodit změny" }).click()
    await waitForPage(page)
  })

  it("saves in a browser that announces one save as two navigations", async (testContext) => {
    const page = await openApp(testContext)
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, "NavigationPrecommitController")
    })
    await page.reload({ waitUntil: "networkidle" })
    await openAnna(page)
    await page.getByRole("textbox", { name: "Poznámka" }).fill("Zkouška")

    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — osoba Anna Nováková").waitFor()
    await waitForPage(page)
  })

  it("leaves when the changes are given up", async (testContext) => {
    const page = await openApp(testContext)

    for (const leave of [
      () => page.keyboard.press("Escape"),
      () => page.evaluate(() => history.back()),
    ]) {
      await openAnna(page)
      await page.getByRole("switch", { name: "Žijící" }).click()
      await leave()
      await page.getByRole("button", { name: "Zahodit změny" }).click()
      await waitForPage(page)
      assert.equal(new URL(page.url()).pathname, PERSON)
    }
  })

  it("cannot be left while it is being saved", async (testContext) => {
    const page = await openApp(testContext)
    await openAnna(page)
    await page.getByRole("textbox", { name: "Poznámka" }).fill("Zkouška")
    await chooseTrouble(page, "slow")

    await page.getByRole("button", { name: "Uložit" }).click()
    // The second one in a row closes a dialog that does not open itself again.
    await page.keyboard.press("Escape")
    await page.keyboard.press("Escape")
    await pressBeside(page)
    await page.getByRole("link", { name: "Zrušit" }).click()
    await page.locator('button[aria-busy="true"]').waitFor()
    assert.equal(await page.locator("#page-dialog:modal").count(), 1)
    assert.equal(await getQuestion(page).count(), 0)

    await page.getByText("Uloženo — osoba Anna Nováková").waitFor()
    await waitForPage(page)
  })

  it("leads to the first field to correct, and asks from then on", async (testContext) => {
    const page = await openApp(testContext, "/persons/add-person")
    assert.equal(
      await page.evaluate(() => document.activeElement?.getAttribute("name")),
      "firstName"
    )
    await page.getByLabel("Příjmení", { exact: true }).fill(" ")
    await page.getByLabel("Datum narození").fill("po válce")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("name") === "lastName"
    )
    assert.equal(
      await page.getByLabel("Datum narození").inputValue(),
      "po válce"
    )

    await page.keyboard.press("Escape")
    await getQuestion(page).waitFor()
    assert.match(
      (await getQuestion(page).textContent()) ?? "",
      /Nová osoba se neuloží\./
    )
  })

  it("unfolds what is to be corrected", async (testContext) => {
    const page = await openApp(testContext, "/persons/add-person")
    await page.getByLabel("Příjmení", { exact: true }).fill("Nová")
    const fold = page.locator("summary")
    const readName = () =>
      page.evaluate(() => document.activeElement?.getAttribute("name"))
    await fold.click()
    for (const label of ["Vlastní události", "Související události"]) {
      await page.getByLabel(label).selectOption({ index: 0 })
    }
    await fold.click()
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Každou událost vyber jen v jednom").waitFor()
    assert.equal(await readName(), "relatedEventsToConnect")

    // What the browser itself refuses, too.
    const select = page.getByLabel("Vlastní události")
    await select.evaluate((node: HTMLSelectElement) => {
      node.required = true
      node.selectedIndex = -1
    })
    await fold.click()
    await select.waitFor({ state: "hidden" })
    await page.getByRole("button", { name: "Uložit" }).click()
    await select.waitFor()
    assert.equal(await readName(), "ownEventsToConnect")
  })

  it("leaves the list where it was", async (testContext) => {
    const page = await openApp(testContext, CONTROLS_PATH)
    await page.locator('form:has([value="large"]) button').click()
    await page.waitForLoadState("load")
    await page.goto("/persons", { waitUntil: "networkidle" })
    const readScroll = () => page.evaluate(() => scrollY)
    const link = page.locator("tbody td:last-child a").nth(40)
    await link.scrollIntoViewIfNeeded()
    const scroll = await readScroll()
    assert.ok(scroll > 1000)

    await link.click()
    await page.locator("#page-dialog:modal").waitFor()
    assert.equal(await readScroll(), scroll)
    await page.mouse.move(20, 300)
    await page.mouse.wheel(0, 400)
    // Long enough for the list to have moved, had the wheel reached it.
    await page.waitForTimeout(300)
    assert.equal(await readScroll(), scroll)
    await page.keyboard.press("Escape")
    await waitForPage(page)
    assert.equal(await readScroll(), scroll)
  })

  it("gives the focus back to the link that opened it, of several to one form", async (testContext) => {
    const page = await openApp(testContext, "/persons/bozena-novotna")
    await page.setViewportSize({ width: 390, height: 500 })
    const readScroll = () => page.evaluate(() => scrollY)
    const waitForFocus = (text: string) =>
      page.waitForFunction(
        (expected) => document.activeElement?.textContent === expected,
        text
      )
    const place = page.getByRole("link", { name: "doplnit místo úmrtí" })
    const facts = page.getByRole("link", { name: "doplnit údaje" })
    for (const link of [place, facts]) {
      const text = (await link.textContent())!
      await link.scrollIntoViewIfNeeded()
      const scroll = await readScroll()
      await link.press("Enter")
      await page.locator("#page-dialog:modal").waitFor()
      await page.keyboard.press("Escape")
      await waitForPage(page)
      await waitForFocus(text)
      assert.equal(await readScroll(), scroll)
    }

    // Filled in only partly, the link is still there and says something else.
    await facts.press("Enter")
    await page.locator("#page-dialog:modal").waitFor()
    await page.getByRole("textbox", { name: "Poznámka" }).fill("Zkouška")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForPage(page)
    await waitForFocus("etnická příslušnost, vyznání, doplnit údaje")

    // The button after the end of the form is another way out of it.
    await place.press("Enter")
    await page.locator("#page-dialog:modal").waitFor()
    const scroll = await readScroll()
    assert.ok(scroll > 0)
    await page.getByRole("link", { name: "Smazat osobu" }).last().click()
    await page.getByRole("heading", { name: "Smazat osobu?" }).waitFor()
    await page.locator('#page-dialog:modal:has-text("Smazat osobu?")').waitFor()
    await page.waitForTimeout(300)
    assert.equal(await readScroll(), scroll)
    await page.keyboard.press("Escape")
    await page.locator('#page-dialog:modal:has-text("Upravit osobu")').waitFor()
    await page.keyboard.press("Escape")
    await waitForPage(page)
    await waitForFocus((await place.textContent())!)

    // What was filled in is no gap any more, so the button to the same form has it, and is in sight.
    await place.press("Enter")
    await page.locator("#page-dialog:modal").waitFor()
    await page.getByLabel("Místo úmrtí").fill("Kolín")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForPage(page)
    await waitForFocus("Upravit osobu")
    const box = (await getEditLink(page).boundingBox())!
    assert.ok(box.y >= 0 && box.y + box.height <= 500, `at ${box.y}`)
  })

  it("is a page of links and a form without a script", async (testContext) => {
    const page = await openApp(testContext)
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
    await page.reload()

    await getEditLink(page).click()
    await page.getByLabel("Příjmení", { exact: true }).fill(" ")
    const deathDate = page.getByLabel("Datum úmrtí")
    assert.ok(await deathDate.isVisible())
    await page.getByRole("switch", { name: "Žijící" }).check()
    assert.ok(!(await deathDate.isVisible()))
    await page.getByText(/^Uložením se smaže zapsané úmrtí/).waitFor()

    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Vyplň příjmení, bez něj").waitFor()
    await page.getByLabel("Příjmení", { exact: true }).fill("Nováková")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — osoba Anna Nováková").waitFor()

    await page
      .getByRole("navigation", { name: "Drobečková" })
      .getByRole("link")
      .click()
    await page.getByRole("link", { name: "Přidat osobu" }).click()
    await page.getByRole("link", { name: "Zavřít formulář" }).click()
    await page.getByRole("heading", { level: 1, name: "Osoby" }).waitFor()
    assert.equal(await page.locator("dialog").count(), 0)
  })
})