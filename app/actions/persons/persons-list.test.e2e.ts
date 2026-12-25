import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../fake/fake-app.server.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The list of the large archive, which has five pages. */
async function openList(testContext: TestContext, hasScript = true) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1100, height: 700 })
  await page.request.post(`${CONTROLS_PATH}/archive`, {
    form: { archive: "large" },
  })
  if (!hasScript) {
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
  }
  await page.goto("/persons", { waitUntil: "networkidle" })
  return page
}

const getField = (page: Page) => page.getByRole("searchbox")

const getNames = (page: Page) => page.locator("tbody td:first-child a")

const readSearch = (page: Page) =>
  page.evaluate(() => decodeURIComponent(location.search))

/** Whether the element with the focus is the one named so. */
const readFocus = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement
    return element?.getAttribute("aria-label") ?? element?.textContent?.trim()
  })

const waitForValue = (page: Page, value: string) =>
  page.waitForFunction(
    (expected) =>
      document.querySelector<HTMLInputElement>('input[type="search"]')
        ?.value === expected,
    value
  )

const FIELD = "Hledat osobu podle jména nebo příjmení"

describe("the list of persons in a browser", () => {
  it("is searched, sorted and paged, with a script and without it", async (testContext) => {
    for (const hasScript of [true, false]) {
      const page = await openList(testContext, hasScript)
      await getField(page).fill("cerny")
      await getField(page).press("Enter")
      await page.getByText("Nalezeno").waitFor()
      assert.equal(await readSearch(page), "?search=cerny")

      await page.getByRole("link", { name: "Roky" }).click()
      await page.locator('[aria-sort="ascending"]:has-text("Roky")').waitFor()
      await page.getByRole("link", { name: "Roky" }).click()
      await page.locator('[aria-sort="descending"]').waitFor()
      assert.equal(
        await readSearch(page),
        "?search=cerny&sort=birth&order=descending"
      )

      await page.getByRole("link", { name: "Zrušit hledání" }).click()
      await page.getByText("Strana 1 z 5").waitFor()
      assert.equal(await readSearch(page), "?sort=birth&order=descending")
      assert.equal(await getField(page).inputValue(), "")

      await page.getByRole("link", { name: "Další strana" }).click()
      await page.getByText("Strana 2 z 5").waitFor()
      assert.equal(await getNames(page).count(), 50)
    }
  })

  it("is searched while somebody types, and the focus stays in the field", async (testContext) => {
    const page = await openList(testContext)
    const field = getField(page)
    const steps = await page.evaluate(() => history.length)
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))

    await field.pressSequentially("horak", { delay: 30 })
    await page.waitForURL("**/persons?search=horak")
    await page.getByText("Nalezeno").waitFor()
    await page.waitForFunction(() => scrollY === 0)
    await field.pressSequentially("ova")
    await page.waitForURL("**/persons?search=horakova")
    assert.equal(await readFocus(page), FIELD)
    assert.equal(await field.inputValue(), "horakova")

    await field.fill("")
    await page.getByText("Strana 1 z 5").waitFor()
    assert.equal(await readSearch(page), "")
    assert.equal(await page.evaluate(() => history.length), steps)
  })

  it("has in the field what the address says after another way through it", async (testContext) => {
    const page = await openList(testContext)
    const field = getField(page)
    await field.fill("horak")
    await page.getByText("Nalezeno").waitFor()
    await page.getByRole("link", { name: "Roky" }).click()
    await page.waitForURL("**/persons?search=horak&sort=birth")
    await field.fill("benes")
    await page.waitForURL("**/persons?search=benes&sort=birth")

    await page.goBack()
    await waitForValue(page, "horak")
    assert.equal(await readSearch(page), "?search=horak")

    await page.getByRole("link", { name: "Zrušit hledání" }).click()
    await page.getByText("Strana 1 z 5").waitFor()
    await waitForValue(page, "")
    await page.locator('input[type="search"]:focus').waitFor()

    await field.fill("nikdo takový")
    await page
      .locator('a[data-gives-search-up]:has-text("Zrušit hledání")')
      .press("Enter")
    await waitForValue(page, "")
    await page.locator('input[type="search"]:focus').waitFor()
  })

  it("loses no word typed around another press, and closes no form for it", async (testContext) => {
    const page = await openList(testContext)
    const field = getField(page)
    await field.pressSequentially("horak")
    await page.getByRole("link", { name: "Roky" }).click()
    await page.waitForURL("**/persons?search=horak&sort=birth")
    assert.equal(await field.inputValue(), "horak")

    const answerSlowly = (address: string) =>
      page.route(address, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 800))
        await route.continue()
      })
    // The search is already on its way when the list is sorted again.
    await answerSlowly("**/persons?search=horakova*")
    const isSent = page.waitForRequest("**/persons?search=horakova*")
    await field.fill("horakova")
    await isSent
    await page.getByRole("link", { name: "Jméno" }).click()
    await page.waitForURL("**/persons?search=horakova")
    await page.locator('tbody a[href$="?search=horakova"]').first().waitFor()
    await page.locator('[aria-sort="ascending"]:has-text("Jméno")').waitFor()

    await answerSlowly("**/persons/edit-person/**")
    await getNames(page).first().click()
    await field.press("Backspace")
    await page.locator("#page-dialog:modal").waitFor()
    // Longer than the pause after which the word would be searched for.
    await page.waitForTimeout(700)
    assert.equal(await page.locator("#page-dialog:modal").count(), 1)
    await waitForValue(page, "horakova")
  })

  it("is the same one after the form of a person, with the focus on the name", async (testContext) => {
    const page = await openList(testContext)
    const view = "?search=horak&sort=birth&page=2"
    await page.goto(`/persons${view}`, { waitUntil: "networkidle" })
    const link = getNames(page).nth(3)
    const id = await link.getAttribute("href")
    const dialog = page.locator("#page-dialog")
    const waitForReturn = async () => {
      await dialog.waitFor({ state: "detached" })
      await page.locator("tbody a:focus").waitFor()
      assert.equal(await readSearch(page), view)
      assert.equal(await page.locator("tbody a:focus").getAttribute("href"), id)
    }

    await link.click()
    await page.locator("#page-dialog:modal").waitFor()
    assert.equal(await readSearch(page), view)
    await page.keyboard.press("Escape")
    await waitForReturn()

    await link.press("Enter")
    await page.locator("#page-dialog:modal").waitFor()
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForReturn()

    // Under another name the person is not in what was found.
    await link.press("Enter")
    await page.locator("#page-dialog:modal").waitFor()
    await page.getByLabel("Příjmení", { exact: true }).fill("Zeman")
    await page.getByRole("button", { name: "Uložit" }).click()
    await dialog.waitFor({ state: "detached" })
    await page.locator("h1:focus").waitFor()
    assert.equal(await readSearch(page), view)
  })
})