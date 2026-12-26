import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openTree(
  testContext: TestContext,
  id: string,
  {
    hasScript = true,
    height = 800,
    width = 1280,
  }: { hasScript?: boolean; height?: number; width?: number } = {}
) {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width, height })
  if (!hasScript) {
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
  }
  await page.goto(`/tree/${id}`, { waitUntil: "networkidle" })
  return page
}

const findPanel = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true })

const waitForFocus = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.activeElement?.textContent === expected,
    text
  )

/** Where the page and the tree are scrolled to. */
const readScroll = (page: Page) =>
  page.evaluate(() => ({
    page: scrollY,
    tree: document.querySelector("[data-tree]")!.scrollLeft,
  }))

const readBox = async (page: Page, selector: string) =>
  (await page.locator(selector).boundingBox())!

describe("the panel beside a tree in a browser", () => {
  for (const hasScript of [true, false]) {
    const kind = hasScript ? "with" : "without"

    it(`leads on to the tree of a relative, ${kind} a script`, async (testContext) => {
      const page = await openTree(testContext, "anna-novakova", { hasScript })
      await findPanel(page, "Anna Nováková")
        .getByRole("link", { name: /^Karel Novotný ?, rodokmen$/ })
        .click()
      await findPanel(page, "Karel Novotný").waitFor()
      await page.waitForFunction(() =>
        document.activeElement?.matches("[data-is-anchor]")
      )
      assert.equal(new URL(page.url()).pathname, "/tree/karel-novotny")
      assert.equal(await page.evaluate(() => scrollY), 0)

      await page.keyboard.press("Enter")
      await page
        .getByRole("heading", { level: 1, name: "Karel Novotný" })
        .waitFor()
    })
  }

  it("keeps the page and the tree where they were under a dialog", async (testContext) => {
    const page = await openTree(testContext, "anna-novakova", { height: 600 })
    await page.evaluate(() => {
      document.querySelector("[data-tree]")!.scrollLeft = 40
      scrollTo(0, 150)
    })
    const scroll = await readScroll(page)
    assert.deepEqual(scroll, { page: 150, tree: 40 })

    await page.getByRole("link", { name: "Upravit osobu" }).click()
    await page.locator("#page-dialog:modal").waitFor()
    await page.keyboard.press("Escape")
    await waitForFocus(page, "Upravit osobu")
    assert.deepEqual(await readScroll(page), scroll)

    await page.getByRole("link", { name: "Upravit osobu" }).click()
    await page.locator("#page-dialog:modal").waitFor()
    // A press that waits for the fade of the first dialog may scroll the page by itself.
    const scrollUnderForm = await readScroll(page)
    await page
      .getByRole("textbox", { name: "Jméno", exact: true })
      .fill("Anežka")
    await page.getByRole("button", { name: "Uložit" }).click()
    await findPanel(page, "Anežka Nováková").waitFor()
    await waitForFocus(page, "Upravit osobu")
    assert.equal(new URL(page.url()).pathname, "/tree/anna-novakova")
    assert.deepEqual(await readScroll(page), scrollUnderForm)
  })

  it("gives the focus to the button that stays when a gap is filled in", async (testContext) => {
    const page = await openTree(testContext, "benes")
    await page.getByRole("link", { name: "doplnit narození" }).click()
    await page.locator("#page-dialog:modal").waitFor()
    await page
      .getByRole("group", { name: "Narození" })
      .getByRole("textbox")
      .first()
      .fill("1850")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — ").waitFor()
    // Other gaps before it lead to the same form.
    await waitForFocus(page, "Upravit osobu")
  })

  it("goes by the tree, which stands still", async (testContext) => {
    const page = await openTree(testContext, "anna-novakova")
    const measure = async () => ({
      panel: await readBox(page, "[data-side-panel]"),
      tree: await readBox(page, "[data-tree]"),
    })
    const { panel, tree } = await measure()
    assert.equal(panel.width, 344)
    assert.equal(panel.x, tree.x + tree.width)
    assert.equal(panel.y, tree.y)

    await page.evaluate(() => scrollTo(0, 1e5))
    const scrolled = await measure()
    assert.equal(scrolled.tree.y, tree.y)
    assert.ok(scrolled.panel.y < panel.y)

    // Too low for the whole tree, so its end stands at the end of the window.
    await page.setViewportSize({ width: 1280, height: 600 })
    await page.evaluate(() => scrollTo(0, 1e5))
    const legend = await readBox(page, "[data-tree] + ul")
    assert.equal(legend.y + legend.height, 600)
  })

  it("stands under the tree in a narrow window and fits it", async (testContext) => {
    const page = await openTree(testContext, "anna-novakova", { width: 390 })
    for (const width of [320, 390, 768, 1111]) {
      await page.setViewportSize({ width, height: 800 })
      const legend = await readBox(page, "[data-tree] + ul")
      const panel = await readBox(page, "[data-side-panel]")
      assert.equal(panel.y, legend.y + legend.height, `${width}`)
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width
      )
    }
  })
})