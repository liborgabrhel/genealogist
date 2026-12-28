import * as assert from "remix/assert"
import { describe, it, type TestContext } from "remix/test"

import { createLargeArchive } from "../../fake/large-archive.ts"
import {
  assertNear,
  drag,
  findControl,
  openTree,
  type Page,
  readTree,
  waitForCentre,
} from "../../fake/open-tree.server.ts"

const RANGE = "?ancestors=4&descendants=3"

const openLargeTree = (testContext: TestContext) =>
  openTree(testContext, {
    archive: createLargeArchive(),
    id: `person-2-0${RANGE}`,
  })

/** The bottom of the legend and the height of the window. */
const measureLegend = (page: Page) =>
  page.evaluate(() => ({
    bottom: document
      .querySelector("[data-tree] + ul, [data-tree-column] > ul")!
      .getBoundingClientRect().bottom,
    window: innerHeight,
  }))

describe("a tree higher than the window", () => {
  it("is in a canvas that ends in it, with the person in the middle", async (testContext) => {
    const page = await openLargeTree(testContext)
    const { bottom, window } = await measureLegend(page)
    assertNear(bottom, window)

    const { anchor } = await readTree(page)
    assertNear(anchor.left, 0)
    assertNear(anchor.top, 0)
  })

  it("moves up and down by a drag and comes back", async (testContext) => {
    const page = await openLargeTree(testContext)
    const before = await readTree(page)
    await drag(page, { left: 700, top: 500 }, { left: 0, top: -120 })
    assertNear((await readTree(page)).top, before.top + 120)
    assert.equal(await page.evaluate(() => scrollY), 0)

    await findControl(page, /^Vycentrovat/).click()
    await waitForCentre(page)
    assertNear((await readTree(page)).anchor.top, 0)
  })

  it("leaves the wheel to the page", async (testContext) => {
    const page = await openLargeTree(testContext)
    const { top } = await readTree(page)
    await page.mouse.move(700, 500)
    await page.mouse.wheel(0, 200)
    await page.waitForFunction(() => scrollY > 0)
    assert.equal((await readTree(page)).top, top)
  })

  it("is walked through by the arrows to its last generation", async (testContext) => {
    const page = await openLargeTree(testContext)
    await page.locator("[data-is-anchor]").focus()
    for (let step = 0; step < 3; step += 1)
      await page.keyboard.press("ArrowDown")
    await page.waitForFunction(() => {
      const node = document.activeElement!.getBoundingClientRect()
      const canvas = document
        .querySelector("[data-tree]")!
        .getBoundingClientRect()
      return node.top >= canvas.top && node.bottom <= canvas.bottom
    })
    const id = await page.evaluate(() => document.activeElement!.id)
    assert.match(id, /^tree-child-person-3-\d+_person-4-\d+_person-5-\d+$/)
  })

  it("is whole on the page without a script", async (testContext) => {
    const page = await openLargeTree(testContext)
    const context = await page
      .context()
      .browser()!
      .newContext({ javaScriptEnabled: false })
    testContext.after(() => context.close())
    const plain = await context.newPage()
    await plain.goto(page.url())

    const { tree, canvas } = await plain.evaluate(() => {
      const canvas = document.querySelector("[data-tree]")!
      return {
        canvas: canvas.clientHeight,
        tree: canvas.firstElementChild!.getBoundingClientRect().height,
      }
    })
    assert.ok(tree > 1000)
    assertNear(canvas, tree)
  })
})