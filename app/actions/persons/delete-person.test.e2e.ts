import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../fake/fake-app.server.ts"

const VIEW = "?search=novot&sort=birth"
const FORM = `/persons/edit-person/josef-novotny${VIEW}`
const PERSON = `/persons/josef-novotny${VIEW}`

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The app at a page, the form of Josef Novotný unless told otherwise. */
async function openApp(
  testContext: TestContext,
  { hasScript = true, path = FORM } = {}
) {
  const app = await createFakeApp({ nodeEnv: "test", slowAnswer: 1500 })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 600 })
  if (!hasScript) {
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
  }
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const getQuestion = (page: Page) =>
  page.getByRole("dialog", { name: "Smazat osobu?" })

const readAddress = (page: Page) =>
  page.evaluate(() => location.pathname + location.search)

/** The page is drawn before its address is written. */
const waitForList = (page: Page) =>
  page.waitForURL((url) => url.pathname + url.search === `/persons${VIEW}`)

const waitForFocus = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.activeElement?.textContent?.trim() === expected,
    text
  )

/** The heading may have the focus a moment before the page guards the dialog. */
async function waitForQuestion(page: Page) {
  await page.locator('#page-dialog:modal:has-text("Smazat osobu?")').waitFor()
  await waitForFocus(page, "Smazat osobu?")
}

/** The one that can be pressed: the page under the form has one too, and comes first. */
const getDeleteLink = (page: Page) =>
  page.getByRole("link", { name: "Smazat osobu" }).last()

const askToDelete = (page: Page) => getDeleteLink(page).click()

describe("deleting a person in a browser", () => {
  it("deletes and brings back over the same list, with a script and without it", async (testContext) => {
    for (const hasScript of [true, false]) {
      const page = await openApp(testContext, { hasScript })
      await askToDelete(page)
      await getQuestion(page).waitFor()
      if (hasScript) await waitForQuestion(page)

      await page.getByRole("button", { name: "Smazat osobu" }).click()
      await page.getByText("Smazáno — osoba Josef Novotný").waitFor()
      await waitForList(page)
      const row = page.locator('a[href*="/persons/josef-novotny"]')
      assert.equal(await row.count(), 0)
      if (hasScript) await waitForFocus(page, "Osoby")

      await page.evaluate(() => scrollTo(0, 300))
      await page.getByRole("button", { name: "Vrátit" }).click()
      await page.getByText("Vráceno — osoba Josef Novotný").waitFor()
      if (hasScript) {
        await waitForFocus(page, "Osoby")
        assert.equal(await page.evaluate(() => scrollY), 300)
      }
      await waitForList(page)
      assert.equal(await row.count(), 1)
    }
  })

  it("leaves the focus where somebody moved it while they waited", async (testContext) => {
    const page = await openApp(testContext)
    await askToDelete(page)
    await waitForQuestion(page)
    await page.getByRole("button", { name: "Smazat osobu" }).click()
    await waitForFocus(page, "Osoby")
    await page.request.post(`${CONTROLS_PATH}/trouble`, {
      form: { trouble: "slow" },
    })

    await page.getByRole("button", { name: "Vrátit" }).click()
    const search = page.getByRole("searchbox")
    await search.focus()
    await page.getByText("Vráceno — osoba Josef Novotný").waitFor()
    await page.waitForTimeout(300)
    assert.ok(await search.evaluate((node) => node === document.activeElement))
  })

  it("leads back to the button in the form, whichever way", async (testContext) => {
    const page = await openApp(testContext)
    for (const leave of [
      () => page.keyboard.press("Escape"),
      () => page.mouse.click(20, 300),
      () => page.getByRole("link", { name: "Zrušit", exact: true }).click(),
      () => page.goBack(),
    ]) {
      await askToDelete(page)
      await waitForQuestion(page)

      await leave()
      await getQuestion(page).waitFor({ state: "detached" })
      await waitForFocus(page, "Smazat osobu")
      assert.equal(await readAddress(page), FORM)
      // The form scrolled to it, from its start.
      const link = await getDeleteLink(page).boundingBox()
      assert.ok(link!.y > 0 && link!.y < 600, `at ${link!.y}`)
    }
  })

  it("scrolls in the window when it is taller, not inside itself", async (testContext) => {
    const page = await openApp(testContext)
    await page.setViewportSize({ width: 320, height: 400 })
    await askToDelete(page)
    await waitForQuestion(page)
    const readBox = () =>
      page.locator("#page-dialog").evaluate((dialog) => {
        const form = dialog.querySelector("form")!
        const { bottom, top } = form.getBoundingClientRect()
        const isWhole = form.scrollHeight <= form.clientHeight
        return { bottom, isWhole, top, width: dialog.scrollWidth }
      })
    const start = await readBox()
    assert.ok(start.isWhole)
    assert.equal(start.top, 16)
    assert.ok(start.bottom > 400)
    assert.equal(start.width, 320)

    await page.mouse.move(5, 200)
    await page.mouse.wheel(0, 2000)
    await page.waitForFunction(
      () => document.querySelector("#page-dialog")!.scrollTop > 0
    )
    await page.getByRole("button", { name: "Smazat osobu" }).focus()
    const end = await readBox()
    assert.ok(end.bottom <= 384, `ends at ${end.bottom}`)
  })

  it("keeps the focus on what it asks, over the page with the same button", async (testContext) => {
    const page = await openApp(testContext)
    await askToDelete(page)
    await waitForQuestion(page)
    await page.waitForTimeout(500)
    await waitForQuestion(page)
  })

  it("leads back to the page of the person when it was opened there", async (testContext) => {
    const page = await openApp(testContext, { path: PERSON })
    for (const leave of [
      () => page.keyboard.press("Escape"),
      () => page.getByRole("link", { name: "Zrušit", exact: true }).click(),
    ]) {
      await askToDelete(page)
      await waitForQuestion(page)
      const scroll = await page.evaluate(() => scrollY)
      assert.ok(scroll > 0)

      await leave()
      await getQuestion(page).waitFor({ state: "detached" })
      await waitForFocus(page, "Smazat osobu")
      assert.equal(await readAddress(page), PERSON)
      assert.equal(await page.evaluate(() => scrollY), scroll)
    }

    const setTrouble = (trouble: string) =>
      page.request.post(`${CONTROLS_PATH}/trouble`, { form: { trouble } })
    const scroll = await page.evaluate(() => scrollY)
    await askToDelete(page)
    await waitForQuestion(page)
    await setTrouble("locked")
    await page.getByRole("button", { name: "Smazat osobu" }).click()
    await page.getByText("Smazat se nepovedlo, databázi používá").waitFor()
    await setTrouble("none")
    await page.keyboard.press("Escape")
    await waitForFocus(page, "Smazat osobu")
    assert.equal(await page.evaluate(() => scrollY), scroll)

    await askToDelete(page)
    await waitForQuestion(page)
    await page.getByRole("button", { name: "Smazat osobu" }).click()
    await waitForList(page)
    await waitForFocus(page, "Osoby")
    // It is another page, so it starts at its top.
    assert.equal(await page.evaluate(() => scrollY), 0)
  })

  it("shows why it was refused, however far it is scrolled", async (testContext) => {
    const page = await openApp(testContext)
    await page.setViewportSize({ width: 390, height: 500 })
    await askToDelete(page)
    await waitForQuestion(page)
    await page.request.post(`${CONTROLS_PATH}/trouble`, {
      form: { trouble: "locked" },
    })

    await page.getByRole("button", { name: "Smazat osobu" }).click()
    const refusal = page.getByText("Smazat se nepovedlo, databázi používá")
    await refusal.waitFor()
    await page.waitForFunction(
      () => document.querySelector("#page-dialog")!.scrollTop === 0
    )
    const box = (await refusal.boundingBox())!
    assert.ok(box.y > 0 && box.y + box.height < 500, `at ${box.y}`)
    const focused = await page.evaluate(() => document.activeElement?.tagName)
    assert.equal(focused, "BUTTON")
  })

  it("asks first about what was not saved in the form", async (testContext) => {
    const page = await openApp(testContext)
    await page.getByLabel("Poznámka").fill("Zkouška")

    await askToDelete(page)
    await page.getByRole("button", { name: "Zahodit změny" }).click()
    await waitForQuestion(page)

    // Nothing is written here, so nothing is asked.
    await page.keyboard.press("Escape")
    await page.getByRole("dialog", { name: "Upravit osobu" }).waitFor()
    assert.equal(await page.getByLabel("Poznámka").inputValue(), "")
  })

  it("cannot be left while the person is being deleted", async (testContext) => {
    const page = await openApp(testContext)
    await askToDelete(page)
    await waitForQuestion(page)
    await page.request.post(`${CONTROLS_PATH}/trouble`, {
      form: { trouble: "slow" },
    })

    await page.getByRole("button", { name: "Smazat osobu" }).click()
    await page.keyboard.press("Escape")
    await page.mouse.click(20, 300)
    await page.getByRole("link", { name: "Zrušit", exact: true }).click()
    await page.getByRole("button", { name: "Mazání…" }).waitFor()
    assert.ok(await getQuestion(page).isVisible())

    await page.getByText("Smazáno — osoba Josef Novotný").waitFor()
    await waitForList(page)
  })
})