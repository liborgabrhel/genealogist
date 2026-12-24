import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../fake/fake-app.server.ts"

/** The controls of the fake app, whose buttons leave a message on the list of persons. */
async function openControls(testContext: TestContext) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.goto(CONTROLS_PATH)
  return page
}

describe("a message", () => {
  it("leaves after 4 seconds, which stop under the pointer", async (testContext) => {
    const page = await openControls(testContext)
    await page.getByRole("button", { name: "Saved" }).click()
    const message = page.locator("[data-message]")
    await message.waitFor()

    await message.hover()
    await page.waitForTimeout(5000)
    assert.ok(await message.isVisible())

    const start = performance.now()
    await page.mouse.move(0, 0)
    await message.waitFor({ state: "hidden" })
    const rest = performance.now() - start
    assert.ok(rest > 1500 && rest < 5000, `left after ${rest} ms`)
  })

  it("stays while its action has the focus, and the action answers with another", async (testContext) => {
    const page = await openControls(testContext)
    await page.getByRole("button", { name: "Deleted" }).click()
    const undo = page.getByRole("button", { name: "Vrátit" })
    await undo.focus()

    const readClocks = () =>
      page
        .locator("[data-message]")
        .evaluate((element) =>
          element
            .getAnimations({ subtree: true })
            .map(({ playState }) => playState)
        )
    assert.deepEqual(await readClocks(), ["paused", "paused"])

    await undo.press("Enter")
    await page.getByText("vrácená osoba Josef Novotný").waitFor()
    assert.equal(await page.locator("[data-message]").count(), 1)
  })

  it("is closed by its button, which hands the focus to the title", async (testContext) => {
    const page = await openControls(testContext)
    await page.getByRole("button", { name: "Failed" }).click()
    await page.waitForLoadState("networkidle")
    const message = page.getByRole("alert").locator("[data-message]")
    assert.equal(
      await message.evaluate((element) => element.getAnimations().length),
      0
    )

    await message.getByRole("button", { name: "Zavřít" }).press("Enter")

    assert.ok(await message.isHidden())
    assert.equal(
      await page.evaluate(() => document.activeElement?.id),
      "page-title"
    )
  })
})