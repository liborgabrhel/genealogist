import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const MOVING = "odchod-do-vidne"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openEvents(testContext: TestContext) {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 700 })
  await page.goto("/events", { waitUntil: "networkidle" })
  return page
}

/** Waits until the focus is on what can be done about the date, with this name, where it was scrolled. */
const waitForDate = (page: Page, name: string) =>
  page.waitForFunction(
    ([id, start]) => {
      const { activeElement } = document
      if (activeElement?.id !== `event-date-${id}`) return false
      if (!activeElement.textContent.startsWith(start!)) return false
      const { bottom, top } = activeElement.getBoundingClientRect()
      return scrollY > 0 && top >= 0 && bottom <= innerHeight
    },
    [MOVING, name] as const
  )

describe("the focus around an unknown date", () => {
  it("stays on the card when the date is left and looked for again", async (testContext) => {
    const page = await openEvents(testContext)
    await page
      .getByRole("button", { name: /^Ponechat datum neznámé ?: Odchod/ })
      .press("Enter")
    await waitForDate(page, "Označit k dohledání")

    await page
      .getByRole("status")
      .getByRole("button", { name: "Označit k dohledání" })
      .click()
    await waitForDate(page, "Doplnit datum")
  })

  it("goes to the date in the form, and back to the way there", async (testContext) => {
    const page = await openEvents(testContext)
    await page.locator(`#event-date-${MOVING}`).click()
    await page.locator('#page-dialog input[name="date"]:focus').waitFor()
    await page.keyboard.press("Escape")
    await waitForDate(page, "Doplnit datum")
  })

  it("comes back to the way to the whole form when that was pressed", async (testContext) => {
    const page = await openEvents(testContext)
    await page.locator(`#event-link-${MOVING}`).click()
    await page.locator('#page-dialog input[name="name"]').fill("Do Vídně")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.locator("#page-dialog").waitFor({ state: "detached" })
    await page.locator(`#event-link-${MOVING}:focus`).waitFor()
  })
})