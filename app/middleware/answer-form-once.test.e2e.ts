import { setTimeout as wait } from "node:timers/promises"

import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeApp } from "../fake/fake-app.server.ts"

const SLOW_ANSWER = 1500

/**
 * The fake app at an address. From the first save on, the slow request is handled at once and its
 * answer comes late, so that something can come between the two.
 */
async function open(testContext: TestContext, path: string, slow: string) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const saves: string[] = []
  const page = await testContext.serve(
    await createTestServer(async (request) => {
      const { pathname } = new URL(request.url)
      const isSave = request.method === "POST" && pathname !== "/theme"
      if (isSave) saves.push(pathname)
      const answer = await app.fetch(request)
      const isSlow = `${request.method} ${pathname}` === slow
      if (isSlow && saves.length > 0) await wait(SLOW_ANSWER)
      return answer
    })
  )
  await page.goto(path, { waitUntil: "networkidle" })
  return { page, saves }
}

describe("a form sent twice in a browser", () => {
  it("saves one person by a double press without a script", async (testContext) => {
    const { page, saves } = await open(
      testContext,
      "/persons/add-person",
      "POST /persons/add-person"
    )
    // The scripts of the app never arrive, so the form is the browser's own.
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
    await page.reload()
    await page.getByLabel("Jméno").fill("Marie")
    await page.getByLabel("Příjmení", { exact: true }).fill("Zkušební")

    const save = page.getByRole("button", { name: "Uložit" })
    // A click of the button itself would wait for the page that the first one asked for.
    const { height, width, x, y } = (await save.boundingBox())!
    for (let press = 0; press < 2; press++) {
      await page.mouse.click(x + width / 2, y + height / 2)
      await wait(300)
    }
    await page.getByText("Uloženo — nová osoba Marie Zkušební").waitFor()

    assert.equal(saves.length, 2)
    await page.goto("/persons?search=zkusebni")
    const persons = page.getByRole("link", { name: /^Marie Zkušební/ })
    assert.equal(await persons.count(), 1)
  })

  for (const [moment, slow] of [
    ["in the middle of the save", "POST /photos/add-photo"],
    ["once it is saved, before the next page comes", "GET /photos"],
  ] as const) {
    it(`saves one photo when the theme is changed ${moment}`, async (testContext) => {
      const { page, saves } = await open(testContext, "/photos/add-photo", slow)
      await page.getByLabel("Název").fill("Zkušební snímek")
      await page.getByLabel("Soubor").setInputFiles({
        buffer: Buffer.from("obraz"),
        mimeType: "image/png",
        name: "snimek.png",
      })

      const save = page.locator('button[data-variant="primary"]')
      const slowRequest = page.waitForRequest(
        (request) =>
          `${request.method()} ${new URL(request.url()).pathname}` === slow
      )
      await save.click()
      await slowRequest
      await wait(300)
      await page.getByRole("button", { name: "Tmavý motiv" }).click()
      await page
        .getByRole("button", { name: "Tmavý motiv", pressed: true })
        .waitFor()
      assert.equal(
        await page.getByLabel("Název").inputValue(),
        "Zkušební snímek"
      )

      await save.click()
      await page.waitForURL("**/photos")
      await page.getByText("Uloženo — nová fotka Zkušební snímek").waitFor()
      assert.equal(saves.length, 2)
      assert.equal(
        await page.getByText("Zkušební snímek", { exact: true }).count(),
        1
      )
    })
  }
})