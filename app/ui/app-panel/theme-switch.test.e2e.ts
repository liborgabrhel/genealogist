import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeApp } from "../../fake/fake-app.server.ts"

const LIGHT_CANVAS = "rgb(245, 241, 233)"
const DARK_CANVAS = "rgb(23, 20, 15)"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The form for a new photo on the fake app, with the system in the light theme. */
async function openForm(testContext: TestContext) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/photos/add-photo", { waitUntil: "networkidle" })
  return page
}

const readCanvas = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor)

/** Waits until the button is the pressed one of the three. */
const waitForChoice = (page: Page, name: string) =>
  page
    .getByRole("group", { name: "Motiv" })
    .getByRole("button", { name, pressed: true })
    .waitFor()

describe("the switch of the theme", () => {
  it("changes the page in place, and goes back to the system's", async (testContext) => {
    const page = await openForm(testContext)
    await page.setViewportSize({ width: 1000, height: 400 })
    await page.getByLabel("Název").fill("Svatba")
    await page.evaluate(() => scrollTo(0, 60))
    const historyLength = await page.evaluate(() => history.length)

    for (const { canvas, label } of [
      { canvas: DARK_CANVAS, label: "Tmavý motiv" },
      { canvas: LIGHT_CANVAS, label: "Motiv podle systému" },
    ]) {
      await page.getByRole("button", { name: label }).press("Enter")
      await waitForChoice(page, label)

      assert.equal(await readCanvas(page), canvas)
      assert.equal(
        await page.evaluate(() =>
          document.activeElement?.getAttribute("aria-label")
        ),
        label
      )
      assert.equal(await page.evaluate(() => scrollY), 60)
    }
    assert.equal(await page.getByLabel("Název").inputValue(), "Svatba")
    assert.equal(await page.evaluate(() => history.length), historyLength)
  })

  it("follows a change of the system's theme until another is chosen", async (testContext) => {
    const page = await openForm(testContext)
    await page.getByLabel("Název").fill("Svatba")

    await page.emulateMedia({ colorScheme: "dark" })
    assert.equal(await readCanvas(page), DARK_CANVAS)
    assert.equal(await page.getByLabel("Název").inputValue(), "Svatba")

    await page.getByRole("button", { name: "Tmavý motiv" }).click()
    await waitForChoice(page, "Tmavý motiv")
    await page.emulateMedia({ colorScheme: "light" })
    assert.equal(await readCanvas(page), DARK_CANVAS)
  })

  it("works without a script", async (testContext) => {
    const page = await openForm(testContext)
    // The scripts of the app never arrive, so the form is the browser's own.
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
    await page.reload()

    // Each choice loads a new page, whose buttons are there before its styles.
    await page.getByRole("button", { name: "Tmavý motiv" }).click()
    await waitForChoice(page, "Tmavý motiv")
    await page.waitForLoadState("load")
    assert.equal(await readCanvas(page), DARK_CANVAS)

    await page.getByRole("button", { name: "Motiv podle systému" }).click()
    await waitForChoice(page, "Motiv podle systému")
    await page.waitForLoadState("load")
    assert.equal(await readCanvas(page), LIGHT_CANVAS)
  })
})