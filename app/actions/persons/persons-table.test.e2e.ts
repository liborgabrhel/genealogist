import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it } from "remix/test"

import { createFakeApp } from "../../fake/fake-app.server.ts"

describe("the row of a person in a browser", () => {
  it("has the parents under a heading, and after a word in a narrow window", async (testContext) => {
    const app = await createFakeApp({ nodeEnv: "test" })
    testContext.after(() => app.close())
    const page = await testContext.serve(await createTestServer(app.fetch))
    const row = page.locator('tr:has(a[href*="/edit-person/marie-novotna"])')
    const parents = row.getByRole("cell").last()
    const heading = page.getByRole("columnheader", { name: "Rodiče" })
    const topOf = async (text: string) =>
      (await parents.getByText(text).boundingBox())!.y

    // Beside the panel the list has the 900 px of its five columns from here on (12n).
    await page.setViewportSize({ width: 1182, height: 900 })
    await page.goto("/persons", { waitUntil: "networkidle" })
    assert.ok(await heading.isVisible())
    assert.equal(await parents.getByText("rodič:").isVisible(), false)
    assert.ok((await topOf("Václav")) < (await topOf("další rodič")))

    await page.setViewportSize({ width: 1181, height: 900 })
    assert.equal(await heading.isVisible(), false)
    assert.ok(await parents.getByText("rodič:").isVisible())
    assert.equal(await topOf("Václav"), await topOf("další rodič"))
  })

  it("reads somebody without a first name by their role", async (testContext) => {
    const app = await createFakeApp({ nodeEnv: "test" })
    testContext.after(() => app.close())
    const page = await testContext.serve(await createTestServer(app.fetch))

    for (const width of [1300, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto("/persons", { waitUntil: "networkidle" })
      for (const name of [
        /^Malý ?, otec osoby Alois Malý$/,
        /^Beneš ?, křestní jméno neuvedeno$/,
      ]) {
        const link = page.getByRole("link", { name })
        assert.equal(await link.count(), 1, `${name} at ${width}`)
      }
    }
  })
})