import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../../fake/fake-app.server.ts"

const SLOW_ANSWER = 1500

/** The form for a new person on the fake app, filled in, with every save it was asked for. */
async function openForm(testContext: TestContext, trouble: string) {
  const app = await createFakeApp({ nodeEnv: "test", slowAnswer: SLOW_ANSWER })
  testContext.after(() => app.close())
  const saves: string[] = []
  const page = await testContext.serve(
    await createTestServer((request) => {
      const { pathname } = new URL(request.url)
      if (request.method === "POST" && !pathname.startsWith(CONTROLS_PATH)) {
        saves.push(pathname)
      }
      return app.fetch(request)
    })
  )

  await page.goto("/persons/add-person", { waitUntil: "networkidle" })
  await page.getByLabel("Jméno").fill("Marie")
  await page.getByLabel("Příjmení", { exact: true }).fill("Zkušební")
  const chooseTrouble = (chosen: string) =>
    page.request.post(`${CONTROLS_PATH}/trouble`, { form: { trouble: chosen } })
  await chooseTrouble(trouble)

  return { chooseTrouble, page, saves }
}

describe("the button that sends a form", () => {
  it("says that it waits and sends the form once", async (testContext) => {
    const { page, saves } = await openForm(testContext, "slow")
    const button = page.locator('button[data-variant="primary"]')
    const status = page.locator("form > :last-child [role=status]")

    await button.click()
    assert.equal(await button.getAttribute("aria-busy"), null)
    await page.locator('button[aria-busy="true"]').waitFor()
    assert.equal(await status.textContent(), "Ukládání…")

    await button.click()
    await page.getByLabel("Jméno").press("Enter")
    await page.getByRole("heading", { level: 1, name: "Osoby" }).waitFor()

    assert.deepEqual(saves, ["/persons/add-person"])
  })

  it("does not say that it saves when the form is left", async (testContext) => {
    const { page, saves } = await openForm(testContext, "slow")

    await page.getByRole("link", { name: "Zrušit" }).click()
    await page.getByRole("button", { name: "Zahodit změny" }).click()
    // Past the 300 ms of the wait, and before the slow answer.
    await page.waitForTimeout(700)
    assert.equal(await page.getByLabel("Jméno").inputValue(), "Marie")
    assert.equal(await page.locator('[aria-busy="true"]').count(), 0)

    await page.getByRole("heading", { level: 1, name: "Osoby" }).waitFor()
    assert.deepEqual(saves, [])
  })

  it("comes back after a refused save, and another button is guarded too", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const { chooseTrouble, page, saves } = await openForm(testContext, "locked")
    const button = page.locator('button[data-variant="primary"]')

    await button.click()
    await page.getByText("databázi používá jiný program").waitFor()
    assert.equal(await page.getByLabel("Jméno").inputValue(), "Marie")
    assert.equal(await button.getAttribute("aria-busy"), null)

    await chooseTrouble("slow")
    const retry = page.getByRole("button", { name: "Zkusit znovu" })
    await retry.click()
    await page.locator('button[aria-busy="true"]').waitFor()
    await retry.click()
    await button.click()
    await page.getByText("Uloženo — nová osoba Marie Zkušební").waitFor()

    assert.equal(saves.length, 2)
  })
})