import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { createLargeArchive } from "../../fake/large-archive.ts"

/** On the first page of the events, and not at its end. */
const FEAST = "slavnost"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openEvents(testContext: TestContext, path = "/events") {
  const app = await createFakeGenealogist(createLargeArchive(), "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 700 })
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const listEventIds = (page: Page) =>
  page
    .locator('a[id^="event-link-"]')
    .evaluateAll((links) =>
      links.map((link) => link.id.replace("event-link-", ""))
    )

/** Waits until the focus is on the way to the form of the event, and that is in the window. */
const waitForFocus = (page: Page, eventId: string) =>
  page.waitForFunction((id) => {
    const link = document.activeElement
    if (link?.id !== `event-link-${id}`) return false
    if (document.querySelector("#page-dialog") !== null) return false
    const { bottom, top } = link.getBoundingClientRect()
    return top >= 0 && bottom <= innerHeight
  }, eventId)

const waitForDialog = (page: Page, title: string) =>
  page.locator(`#page-dialog:modal:has-text("${title}")`).waitFor()

async function openForm(page: Page, eventId: string) {
  await page.locator(`#event-link-${eventId}`).click()
  await waitForDialog(page, "Upravit událost")
}

async function deleteEvent(page: Page, eventId: string) {
  await openForm(page, eventId)
  await page.getByRole("link", { name: "Smazat událost" }).click()
  await waitForDialog(page, "Smazat událost?")
  await page.getByRole("button", { name: "Smazat událost" }).click()
}

describe("the focus after a dialog over all events", () => {
  it("returns to the event, corrected or not", async (testContext) => {
    const page = await openEvents(testContext)
    await openForm(page, FEAST)
    await page.keyboard.press("Escape")
    await waitForFocus(page, FEAST)

    await openForm(page, FEAST)
    await page.getByRole("textbox", { name: "Název" }).fill("Slavnost")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForFocus(page, FEAST)
  })

  it("goes to the neighbour of an event that has left, and to the event when it is shown", async (testContext) => {
    const page = await openEvents(testContext)
    const ids = await listEventIds(page)
    await openForm(page, FEAST)
    await page.getByRole("textbox", { name: "Datum" }).fill("2023")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForFocus(page, ids[ids.indexOf(FEAST) + 1]!)

    await page.getByRole("link", { name: /^Ukázat událost/ }).click()
    await waitForFocus(page, FEAST)
  })

  it("stays on the page when its last event has moved to an earlier one", async (testContext) => {
    const page = await openEvents(testContext, "/events?page=2")
    const ids = await listEventIds(page)
    await openForm(page, ids.at(-1)!)
    await page.getByRole("textbox", { name: "Datum" }).fill("1700")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForFocus(page, ids.at(-2)!)
  })

  it("returns from a dialog about a person to the event that led there", async (testContext) => {
    const page = await openEvents(
      testContext,
      `/persons/add-relationship/person-0-0?from=events&event=${FEAST}`
    )
    await waitForDialog(page, "Přidat vztah")
    await page.keyboard.press("Escape")
    await waitForFocus(page, FEAST)
  })

  it("goes over the end of a page after a deletion, and back with the event", async (testContext) => {
    const page = await openEvents(testContext)
    const last = (await listEventIds(page)).at(-1)!
    await deleteEvent(page, last)
    await page.locator(`#event-link-${last}`).waitFor({ state: "detached" })
    const next = (await listEventIds(page)).at(-1)!
    await waitForFocus(page, next)

    await page.getByRole("button", { name: "Vrátit" }).click()
    await waitForFocus(page, last)
    // The address follows the page that came with the redirect.
    await page.waitForURL(({ pathname }) => pathname === "/events")

    await page.goto("/events?page=999", { waitUntil: "networkidle" })
    const ids = await listEventIds(page)
    await deleteEvent(page, ids.at(-1)!)
    await waitForFocus(page, ids.at(-2)!)
  })
})