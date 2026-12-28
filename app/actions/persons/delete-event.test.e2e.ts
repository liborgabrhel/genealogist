import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const JOSEF = "/persons/josef-novotny"
const WEDDING = "/persons/edit-event/josef-novotny/svatba-novotnych"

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

const waitForDialog = (page: Page, title: string) =>
  page.locator(`#page-dialog:modal:has-text("${title}")`).waitFor()

const waitForNoDialog = (page: Page) =>
  page.locator("#page-dialog").waitFor({ state: "detached" })

/** Waits until the focus is on a link that leads there. */
const waitForLinkFocus = (page: Page, path: string) =>
  page.waitForFunction(
    (expected) =>
      document.activeElement?.getAttribute("href")?.startsWith(expected),
    path
  )

const getDeleteLink = (page: Page) =>
  page.getByRole("link", { name: "Smazat událost" })

const confirm = (page: Page) =>
  page.getByRole("button", { name: "Smazat událost" }).click()

/** Opens the form of the event from the timeline and the question from the form. */
async function askToDelete(page: Page, path: string) {
  await page.locator(`a[href="${path}"]`).click()
  await waitForDialog(page, "Upravit událost")
  await getDeleteLink(page).click()
  await waitForDialog(page, "Smazat událost?")
}

const toQuestion = (path: string) => path.replace("edit-event", "delete-event")

describe("deleting an event in a browser", () => {
  it("goes back to the form, and asks before a change in it is lost", async (testContext) => {
    const page = await openApp(testContext, JOSEF)
    await askToDelete(page, WEDDING)
    // Enter by mistake deletes nothing.
    assert.equal(
      await page.evaluate(() => document.activeElement?.tagName),
      "H2"
    )
    await page.keyboard.press("Escape")
    await waitForDialog(page, "Upravit událost")
    await waitForLinkFocus(page, toQuestion(WEDDING))

    await page.getByRole("textbox", { name: "Název" }).fill("Svatba")
    await getDeleteLink(page).click()
    await page.getByText("Změny v téhle události se neuloží.").waitFor()
    await page.getByRole("button", { name: "Zpět do formuláře" }).click()
    assert.ok(await getDeleteLink(page).isVisible())
  })

  it("leaves the focus on the next event, and gives it back with the event", async (testContext) => {
    const page = await openApp(testContext, JOSEF)
    const links = page.locator('a[href*="/edit-event/"]')
    const paths = await links.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href")!)
    )
    const next = paths[paths.indexOf(WEDDING) + 1]!
    await askToDelete(page, WEDDING)
    await confirm(page)
    await waitForNoDialog(page)
    await waitForLinkFocus(page, next)
    assert.equal(await page.locator(`a[href="${WEDDING}"]`).count(), 0)

    await page.getByRole("button", { name: "Vrátit" }).click()
    await page.getByText("Vráceno — událost Sňatek").waitFor()
    await waitForLinkFocus(page, WEDDING)

    // The last one leaves it to the one before.
    await askToDelete(page, paths.at(-1)!)
    await confirm(page)
    await waitForNoDialog(page)
    await waitForLinkFocus(page, paths.at(-2)!)
  })

  it("deletes and brings back without a script", async (testContext) => {
    const page = await openApp(testContext, WEDDING, { hasScript: false })
    await getDeleteLink(page).click()
    await confirm(page)
    await page.waitForURL(`**${JOSEF}`)
    assert.equal(await page.locator(`a[href="${WEDDING}"]`).count(), 0)
    await page.getByRole("button", { name: "Vrátit" }).click()
    await page.getByText("Vráceno — událost Sňatek").waitFor()
    assert.equal(await page.locator(`a[href="${WEDDING}"]`).count(), 1)
  })
})