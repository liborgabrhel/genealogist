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

describe("the filter of the events in a browser", () => {
  it("changes the page at once and keeps the focus, and Back returns the choice", async (testContext) => {
    const page = await openEvents(testContext)
    const type = page.getByLabel("Typ události")

    await type.focus()
    await type.selectOption({ index: 1 })
    await page.getByText(/^Nalezeno/).waitFor()
    assert.match(new URL(page.url()).search, /^\?eventType=[^&]+$/)
    await waitForFocus(page, 'select[name="eventType"]')

    await page.goBack()
    await page.getByText(/^Nalezeno/).waitFor({ state: "detached" })
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLSelectElement>('[name="eventType"]')!
          .value === ""
    )
  })

  it("gives the focus to the control that has been cleared", async (testContext) => {
    const page = await openEvents(
      testContext,
      "/events?dates=missing&fromYear=1900"
    )
    await page.getByLabel("Zrušit rozsah let").press("Enter")
    await waitForFocus(page, 'input[name="fromYear"]')
    assert.equal(await page.getByLabel("Roky od").inputValue(), "")
    assert.equal(new URL(page.url()).search, "?dates=missing")

    await page.getByRole("link", { name: "Zrušit filtr" }).press("Enter")
    await waitForFocus(page, 'select[name="eventType"]')
    assert.ok(!(await page.locator('[name="dates"]').isChecked()))
  })

  it("uses the years on Enter, and goes to the one it cannot read", async (testContext) => {
    const page = await openEvents(testContext)
    await page.getByLabel("Rok do").fill("19")
    await page.getByLabel("Rok do").press("Enter")
    await page.getByText("Napiš rok čtyřmi číslicemi, třeba 1931.").waitFor()
    await waitForFocus(page, 'input[name="toYear"]')

    await page.getByLabel("Rok do").fill("1900")
    await page.getByLabel("Rok do").press("Enter")
    await page.getByText(/^Nalezeno/).waitFor()
    assert.equal(new URL(page.url()).search, "?toYear=1900")
    await waitForFocus(page, 'input[name="toYear"]')
  })

  it("leaves the focus with somebody who has gone on meanwhile", async (testContext) => {
    const page = await openEvents(testContext, "/events?toYear=1900")
    await page.route("**/events", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400))
      await route.continue()
    })
    await page.getByRole("link", { name: "Zrušit filtr" }).press("Enter")
    await page.getByLabel("Rok do").fill("19")
    await page.getByText(/^Nalezeno/).waitFor({ state: "detached" })
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLInputElement>('[name="toYear"]')!.value ===
        "19"
    )
    await waitForFocus(page, 'input[name="toYear"]')
  })

  it("goes to the next missing date once one is filled in", async (testContext) => {
    const page = await openEvents(testContext, "/events?dates=missing")
    const next = await page
      .locator('a[id^="event-date-"]')
      .nth(1)
      .getAttribute("id")
    await page.locator('a[id^="event-date-"]').first().press("Enter")
    await page.locator('#page-dialog input[name="date"]').fill("1938")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForFocus(page, `[id="${next}"]`)
  })

  it("leads out of the filter once its only event is deleted", async (testContext) => {
    const page = await openEvents(testContext, "/events?toYear=1845")
    const link = page.locator('a[id^="event-link-"]')
    assert.equal(await link.count(), 1)
    await link.press("Enter")
    await page.getByRole("link", { name: "Smazat událost" }).click()
    await page.getByRole("button", { name: /^Smazat/ }).click()
    await waitForFocus(page, "#clear-event-filter")
  })

  it("leads out of the filter once the last date is left unknown", async (testContext) => {
    const page = await openEvents(testContext, "/events?dates=missing")
    const leave = page.getByRole("button", { name: /^Ponechat datum neznámé/ })
    for (let left = await leave.count(); left > 0; left--) {
      await leave.first().press("Enter")
      await page.waitForFunction(
        (count) =>
          document.querySelectorAll('form[action*="leave-undated"]').length ===
          count,
        left - 1
      )
    }
    await waitForFocus(page, "#clear-event-filter")
  })
})