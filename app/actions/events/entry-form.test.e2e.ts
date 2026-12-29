import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openEvents(testContext: TestContext, path = "/events") {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const waitForFocus = (page: Page, selector: string) =>
  page.locator(`${selector}:focus`).waitFor()

const getForm = (page: Page) => page.locator("[data-form-beside] form")

const getField = (page: Page, name: string) =>
  getForm(page).locator(`input[name="${name}"]`)

const getQuestion = (page: Page) =>
  page.getByRole("dialog", { name: "Zahodit rozepsanou událost?" })

const getChosen = (page: Page, name: string) =>
  getForm(page)
    .locator("select[name='owners'] > option:checked")
    .filter({ hasText: name })

async function choose(page: Page, name: string) {
  const field = getForm(page).getByRole("combobox", {
    name: "Čí je to událost",
  })
  await field.fill(name)
  await page.getByRole("option", { name }).first().waitFor()
  await field.press("Enter")
  await getChosen(page, name).waitFor({ state: "attached" })
}

/** Writes a wedding and sends it. */
async function saveWedding(page: Page) {
  await getField(page, "type").fill("Sňatek")
  await getField(page, "date").fill("12. 5. 1923")
  await getField(page, "place").fill("Kutná Hora")
  await choose(page, "Bohumil Malý")
  await choose(page, "Růžena Hájková")
  await getForm(page).getByRole("button", { name: "Uložit" }).click()
  await page.waitForURL(/after=/)
  await page.getByText("Uloženo — Sňatek").waitFor()
}

describe("the form of a new event beside the others in a browser", () => {
  it("takes the focus when it opens, and gives it back when it closes", async (testContext) => {
    const page = await openEvents(testContext)
    await page.evaluate(() => scrollTo(0, 900))
    // The focus alone may move the page, before the form comes.
    await page.locator("#add-event").focus()
    const scrolled = await page.evaluate(() => scrollY)
    await page.keyboard.press("Enter")
    await waitForFocus(page, 'input[name="type"]')
    assert.equal(await page.evaluate(() => scrollY), scrolled)

    await getField(page, "date").focus()
    await page.keyboard.press("Escape")
    await page.locator("#add-event").click()
    await waitForFocus(page, 'input[name="type"]')
    assert.equal(new URL(page.url()).pathname, "/events/add-event")

    await getForm(page).getByRole("link", { name: "Zrušit" }).press("Enter")
    await waitForFocus(page, "#add-event")
    assert.equal(new URL(page.url()).pathname, "/events")
  })

  it("keeps what is typed while the events are filtered, turned and corrected", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await getField(page, "date").fill("1931")
    await choose(page, "Růžena Hájková")

    const type = page.locator('select[name="eventType"]')
    await type.focus()
    await type.selectOption({ index: 1 })
    await page.getByText(/^Nalezeno/).waitFor()
    await waitForFocus(page, 'select[name="eventType"]')
    await page.getByRole("link", { name: "Zrušit filtr" }).click()
    await page.getByText(/^Nalezeno/).waitFor({ state: "detached" })
    await page.getByRole("link", { name: "Další strana" }).click()
    await page.getByText("Strana 2 z 2").waitFor()

    await page
      .getByRole("link", { name: /^Upravit událost/ })
      .first()
      .click()
    const dialog = page.locator("#page-dialog")
    await dialog.getByLabel("Název").fill("Opraveno")
    await dialog.getByRole("button", { name: "Uložit" }).click()
    await dialog.waitFor({ state: "detached" })
    await page.getByRole("heading", { name: "Opraveno" }).waitFor()

    assert.equal(await getField(page, "date").inputValue(), "1931")
    assert.equal(await getChosen(page, "Růžena Hájková").count(), 1)
  })

  it("asks before something typed is lost, and lets it go", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await choose(page, "Růžena Hájková")
    await page.getByRole("link", { name: /^Osoby/ }).click()
    await getQuestion(page).waitFor()
    await page.getByRole("button", { name: "Zpět do formuláře" }).click()
    await getQuestion(page).waitFor({ state: "hidden" })
    assert.equal(new URL(page.url()).pathname, "/events/add-event")

    await getForm(page).getByRole("link", { name: "Zrušit" }).click()
    await page.getByRole("button", { name: "Zahodit změny" }).click()
    await waitForFocus(page, "#add-event")
    await page.locator("#add-event").press("Enter")
    await waitForFocus(page, 'input[name="type"]')
    assert.equal(await getChosen(page, "Růžena Hájková").count(), 0)
  })

  it("keeps a form that came back with an error, and what is wrong with it", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await getField(page, "type").fill("Křest")
    await getField(page, "date").fill("12. 5. 1923")
    await getForm(page).getByRole("button", { name: "Uložit" }).click()
    const error = page.getByText("Vyber aspoň jednu osobu v kterémkoli")
    await error.waitFor()
    await page.waitForFunction(() =>
      document.activeElement?.matches('[aria-invalid="true"]')
    )

    await page.getByRole("link", { name: "Seznam" }).click()
    await page.getByRole("table", { name: "Události" }).waitFor()
    assert.equal(await getField(page, "date").inputValue(), "12. 5. 1923")
    assert.equal(await error.count(), 1)

    await page.getByRole("link", { name: /^Osoby/ }).click()
    await getQuestion(page).waitFor()
  })

  it("goes on with the next event after a save, and leaves the kept values without a question", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await saveWedding(page)
    await waitForFocus(page, 'input[name="date"]')
    assert.equal(await getField(page, "date").inputValue(), "")
    assert.equal(await getField(page, "type").inputValue(), "Sňatek")

    await page.getByRole("link", { name: /^Ukázat událost/ }).click()
    await waitForFocus(page, "[data-is-new] a")

    await page.getByRole("link", { name: /^Osoby/ }).click()
    await page.waitForURL("**/persons")
  })

  it("leads through the marriage back to the next event", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await saveWedding(page)
    await getField(page, "date").fill("1931")
    await page.getByRole("link", { name: /^Přidat manželství/ }).click()
    const dialog = page.locator("#page-dialog")
    await dialog.getByRole("button", { name: "Uložit" }).click()
    await dialog.waitFor({ state: "detached" })
    await waitForFocus(page, 'input[name="date"]')
    assert.equal(await getField(page, "date").inputValue(), "1931")
    assert.equal(
      await page.getByRole("link", { name: /^Přidat manželství/ }).count(),
      0
    )
  })

  it("asks over a dialog that would lead out of it", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await getField(page, "date").fill("1931")
    await page
      .getByRole("link", { name: /^Upravit událost/ })
      .first()
      .click()
    await page.locator("#page-dialog").waitFor()
    await page.evaluate(() => void window.navigation.navigate("/persons"))
    await getQuestion(page).waitFor()
    // The page under a dialog is inert, and only the question on top of both is not.
    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await page.waitForURL("**/persons")
  })

  it("lets nothing on the page interrupt a save", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    let sent = 0
    await page.route("**/events/add-event*", async (route) => {
      if (route.request().method() === "POST") {
        sent += 1
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }
      await route.continue()
    })
    await getField(page, "type").fill("Křest")
    await getField(page, "date").fill("1931")
    await choose(page, "Růžena Hájková")
    await getForm(page).getByRole("button", { name: "Uložit" }).click()
    const type = page.locator('select[name="eventType"]')
    await type.selectOption({ index: 1 })

    await page.getByText("Uloženo — Křest").waitFor()
    await waitForFocus(page, 'input[name="date"]')
    assert.equal(await getField(page, "date").inputValue(), "")
    assert.equal(await type.inputValue(), "")
    assert.equal(sent, 1)
  })

  it("keeps what is typed when Back leads to an event that is gone", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await getField(page, "date").fill("1931")
    await page
      .getByRole("link", { name: /^Upravit událost/ })
      .first()
      .click()
    const dialog = page.locator("#page-dialog")
    await dialog.getByRole("link", { name: "Smazat událost" }).click()
    await dialog.getByRole("button", { name: "Smazat událost" }).click()
    await dialog.waitFor({ state: "detached" })

    await page.goBack()
    await page.getByText("Událost neexistuje").waitFor()
    assert.equal(await getField(page, "date").inputValue(), "1931")
    assert.equal(new URL(page.url()).pathname, "/events/add-event")
  })

  it("stands over the events in a narrow window and starts at its top after a save", async (testContext) => {
    const page = await openEvents(testContext, "/events/add-event")
    await page.setViewportSize({ width: 390, height: 844 })
    await saveWedding(page)
    await waitForFocus(page, 'input[name="date"]')
    const { left, top } = await page.evaluate(() => {
      const strip = document.querySelector("[data-saved-strip]")!
      return {
        left: document.documentElement.scrollWidth - innerWidth,
        top: strip.getBoundingClientRect().top,
      }
    })
    assert.equal(left, 0)
    assert.ok(top > 0 && top < 200, `The strip is at ${top}`)
  })
})