import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const JOSEF = "/persons/josef-novotny"
const MEETING = "/persons/edit-event/vojtech-novotny/rodinny-sraz"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openApp(
  testContext: TestContext,
  path: string,
  { hasScript = true } = {}
) {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 900 })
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

const save = (page: Page) =>
  page.getByRole("button", { name: "Uložit" }).click()

const waitForDialog = (page: Page) =>
  page.locator('#page-dialog:modal:has-text("Upravit událost")').waitFor()

const waitForNoDialog = (page: Page) =>
  page.locator("#page-dialog").waitFor({ state: "detached" })

/** Waits until the focus is on a link that leads there. */
const waitForLinkFocus = (page: Page, path: string) =>
  page.waitForFunction(
    (expected) =>
      document.activeElement?.getAttribute("href")?.startsWith(expected),
    path
  )

const getOwners = (page: Page) =>
  page.getByRole("combobox", { name: "Čí je to událost" })

const getPlacement = (page: Page, name: string) =>
  page.getByRole("combobox", { name: `Zařazení: ${name}` })

describe("correcting an event in a browser", () => {
  it("goes there and back, and the focus finds the event under its new name", async (testContext) => {
    const page = await openApp(testContext, JOSEF)
    const path = "/persons/edit-event/josef-novotny/svatba-novotnych"
    const link = page.locator(`a[href="${path}"]`)
    await link.click()
    await waitForDialog(page)
    await page.keyboard.press("Escape")
    await waitForNoDialog(page)
    await waitForLinkFocus(page, path)

    await link.click()
    await waitForDialog(page)
    const name = page.getByRole("textbox", { name: "Název" })
    await name.fill("Svatba")
    await page.keyboard.press("Escape")
    await page.getByText("Změny v téhle události se neuloží.").waitFor()
    await page.getByRole("button", { name: "Zpět do formuláře" }).click()
    await save(page)
    await waitForNoDialog(page)
    await page.getByText("Uloženo — Svatba").waitFor()
    await waitForLinkFocus(page, path)
    assert.match((await link.textContent()) ?? "", /událost: Svatba, /)
  })

  it("leaves the focus to a new event when this one has left the timeline", async (testContext) => {
    const page = await openApp(testContext, JOSEF)
    await page
      .locator('a[href="/persons/edit-event/josef-novotny/svatba-novotnych"]')
      .click()
    await waitForDialog(page)
    await page.getByRole("button", { name: /^Odebrat.*Josef/ }).click()
    await save(page)
    await waitForNoDialog(page)
    await page.getByText(/^Událost v archivu zůstala\./).waitFor()
    await waitForLinkFocus(page, "/persons/add-event/josef-novotny")
  })

  it("moves somebody nobody has placed to a field and back", async (testContext) => {
    const page = await openApp(testContext, MEETING)
    await waitForDialog(page)
    const helena = getPlacement(page, "Helena Novotná")
    await helena.waitFor()

    await getOwners(page).fill("Helena Novotná")
    const option = page.getByRole("option", { name: /Helena Novotná/ })
    assert.match((await option.textContent()) ?? "", /bez zařazení$/)
    await page.keyboard.press("Enter")
    await page
      .getByText("Osoba Helena Novotná se přesunula z oddílu „Bez zařazení“.")
      .waitFor({ state: "attached" })
    await helena.waitFor({ state: "detached" })

    // The form comes back with her in the field, and still knows that nobody had placed her.
    await page.getByRole("textbox", { name: "Datum" }).fill("po válce")
    await save(page)
    await page.locator('input[name="date"][aria-invalid="true"]').waitFor()
    assert.equal(await helena.count(), 0)
    await page.getByRole("button", { name: /^Odebrat.*Helena/ }).click()
    await helena.waitFor()
    assert.equal(await helena.inputValue(), "unplaced")
  })

  it("leads to the answer that is wrong, which the next one takes away", async (testContext) => {
    const page = await openApp(testContext, MEETING)
    await waitForDialog(page)
    await page.locator('#page-dialog input[name="type"]').fill("Narození")
    const vojtech = getPlacement(page, "Vojtěch Novotný")
    await vojtech.selectOption("own")
    await save(page)
    const error = page.getByText(/Osoba Vojtěch Novotný už má vlastní narození/)
    await error.waitFor()
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute("name") ===
        "placement.vojtech-novotny"
    )
    assert.equal(await vojtech.getAttribute("aria-invalid"), "true")
    await vojtech.selectOption("related")
    await error.waitFor({ state: "detached" })
    await save(page)
    await waitForNoDialog(page)
  })

  it("places and takes away without a script", async (testContext) => {
    const page = await openApp(testContext, MEETING, { hasScript: false })
    // Whoever has an answer of their own is not offered a second time.
    assert.equal(
      await page
        .locator('select[name="owners"] option[value="helena-novotna"]')
        .count(),
      0
    )
    await page
      .locator('select[name="placement.helena-novotna"]')
      .selectOption("removed")
    await save(page)
    await waitForNoDialog(page)
    await page.goto("/persons/helena-novotna")
    assert.equal(await page.getByText("Rodinný sraz").count(), 0)
    await page.goto("/persons/vojtech-novotny")
    assert.equal(await page.getByText("zařazení neuvedeno").count(), 1)
  })
})