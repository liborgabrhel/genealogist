import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { type FakeArchive } from "../../fake/fake-archive.ts"
import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"
import { TANGLED_FAMILY } from "../../fake/tangled-family.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openTree(
  testContext: TestContext,
  path: string,
  {
    archive = NOVOTNY_FAMILY,
    hasScript = true,
  }: { archive?: FakeArchive; hasScript?: boolean } = {}
) {
  const app = await createFakeGenealogist(archive, "test")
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

/** How far the middle of the anchor is from the middle of what is seen of the tree. */
const measureOffset = (page: Page) =>
  page.evaluate(() => {
    const canvas = document
      .querySelector("[data-tree]")!
      .getBoundingClientRect()
    const anchor = document
      .querySelector("[data-is-anchor]")!
      .getBoundingClientRect()
    return Math.abs(anchor.x + anchor.width / 2 - canvas.x - canvas.width / 2)
  })

const waitForAnchor = (page: Page, name: string) =>
  page.waitForFunction(
    (expected) =>
      document
        .querySelector("[data-is-anchor]")
        ?.textContent?.includes(expected) &&
      document.activeElement?.matches("[data-is-anchor]"),
    name
  )

describe("a tree in a browser", () => {
  it("goes from person to person, and from the anchor to the person", async (testContext) => {
    const page = await openTree(testContext, "/tree/anna-novakova")
    await page.getByRole("link", { name: /Josef Novotný, otec,/ }).click()
    await waitForAnchor(page, "Josef Novotný")
    assert.equal(new URL(page.url()).pathname, "/tree/josef-novotny")
    // Ten children are wider than the window, so the tree opens in the middle.
    assert.ok((await measureOffset(page)) < 1)

    await page.keyboard.press("Enter")
    await page.waitForURL("**/persons/josef-novotny")
    await page.getByRole("link", { name: "Rodokmen", exact: true }).click()
    await page.waitForURL("**/tree/josef-novotny")
  })

  for (const hasScript of [true, false]) {
    const kind = hasScript ? "with" : "without"

    it(`scrolls by itself in a narrow window, ${kind} a script`, async (testContext) => {
      const page = await openTree(testContext, "/tree/viktor-vrana", {
        archive: TANGLED_FAMILY,
        hasScript,
      })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.reload({ waitUntil: "networkidle" })

      assert.ok((await measureOffset(page)) < 1)
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      )
      await page.getByRole("link", { name: /^.*Ctibor Havel, otec,/ }).click()
      await waitForAnchor(page, "Ctibor Havel")
    })
  }

  it("opens in the middle where CSS does not scroll by itself", async (testContext) => {
    const page = await openTree(testContext, "/tree/anna-novakova")
    await page.addInitScript(() => {
      CSS.supports = () => false
    })
    await page.route("**/tree/*", async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      await route.fulfill({
        response,
        body: body.replaceAll("scroll-initial-target", "scroll-initial-none"),
      })
    })
    await page.reload({ waitUntil: "networkidle" })
    await page.getByRole("link", { name: /Josef Novotný, otec,/ }).click()
    await waitForAnchor(page, "Josef Novotný")
    assert.ok((await measureOffset(page)) < 1)

    await page.reload({ waitUntil: "networkidle" })
    assert.ok((await measureOffset(page)) < 1)
  })

  it("keeps every name inside its node", async (testContext) => {
    const page = await openTree(testContext, "/tree/viktor-vrana", {
      archive: TANGLED_FAMILY,
    })

    const overflowing = await page.evaluate(() =>
      [...document.querySelectorAll("[data-shape] b")]
        .filter((name) => {
          const node = name.closest("[data-shape]")!.getBoundingClientRect()
          const words = name.parentElement!.getBoundingClientRect()
          return words.top < node.top || words.bottom > node.bottom
        })
        .map((name) => name.textContent)
    )
    assert.deepEqual(overflowing, [])
  })
})