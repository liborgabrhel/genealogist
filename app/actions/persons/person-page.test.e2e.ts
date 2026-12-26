import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openApp(
  testContext: TestContext,
  path: string,
  hasScript = true
) {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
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

const waitForTitle = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true }).waitFor()

const waitForFocus = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.activeElement?.textContent === expected,
    text
  )

describe("the page of a person in a browser", () => {
  it("is where a relationship is added and a relative is opened", async (testContext) => {
    const page = await openApp(testContext, "/persons/anna-novakova?search=nov")
    await page.getByRole("link", { name: "Marie Novotná" }).click()
    await waitForTitle(page, "Marie Novotná")
    // Another person is another page, so it starts at its top.
    assert.equal(await page.evaluate(() => scrollY), 0)

    const parent = page.getByRole("link", { name: "přidat rodiče" })
    const text = (await parent.textContent())!
    await parent.click()
    await page.locator("#page-dialog:modal").waitFor()
    await page.keyboard.press("Escape")
    await waitForFocus(page, text)

    await parent.click()
    await page.locator("#page-dialog:modal").waitFor()
    await page.getByRole("radio", { name: "Rodič otec" }).check()
    const field = page.getByRole("combobox", { name: "Druhá osoba" })
    await field.fill("terezie")
    await field.press("Enter")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — Terezie Novotná, matka osoby").waitFor()
    // The gap is filled in, so the button to the same form has the focus.
    await waitForFocus(page, "Přidat vztah")
    assert.equal(await parent.count(), 0)
    await page.waitForURL("**/persons/marie-novotna?search=nov")
  })

  it("leads from the list to the form and back without a script", async (testContext) => {
    const view = "?search=novak&sort=birth"
    const page = await openApp(testContext, `/persons${view}`, false)
    await page.getByRole("link", { name: "Jiří Novák", exact: true }).click()
    await waitForTitle(page, "Jiří Novák")
    await page.getByRole("link", { name: "Upravit osobu" }).click()
    await page.getByRole("textbox", { name: "Poznámka" }).fill("Zkouška")
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForTitle(page, "Jiří Novák")
    await page.getByRole("region", { name: "Poznámka" }).waitFor()
    await page
      .getByRole("navigation", { name: "Drobečková" })
      .getByRole("link")
      .click()
    await waitForTitle(page, "Osoby")
    assert.equal(new URL(page.url()).search, view)
  })

  it("fits a narrow window, whatever is known", async (testContext) => {
    const page = await openApp(testContext, "/persons")
    await page.setViewportSize({ width: 320, height: 700 })
    for (const id of [
      "anna-novakova",
      "antonin-novotny",
      "bozena-novotna",
      "vojtech-novotny",
      "benes",
    ]) {
      await page.goto(`/persons/${id}`)
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth
      )
      assert.equal(width, 320, id)
    }
  })
})