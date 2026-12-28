import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  assertNear,
  findControl,
  openTree,
  type Page,
  readTree,
  waitForScale,
} from "../../fake/open-tree.server.ts"

const findSwitch = (page: Page, name: string) =>
  page.getByRole("switch", { name })

const readMark = (page: Page) =>
  page
    .locator('[data-tree] [data-mark="parentless"]')
    .first()
    .evaluate((element) => element.getBoundingClientRect().width)

describe("a switch in the legend of a tree", () => {
  it("shows the marks, moves nothing and keeps the focus", async (testContext) => {
    const page = await openTree(testContext, { id: "josef-novotny" })
    const parentless = findSwitch(page, "rodiče neuvedeni")
    const before = await readTree(page)
    const place = await parentless.boundingBox()

    await parentless.focus()
    await page.keyboard.press("Space")
    await page.waitForURL(/\?parentless=marked$/)
    await page.locator('[data-tree] [data-mark="parentless"]').first().waitFor()

    assert.deepEqual(await readTree(page), before)
    assert.deepEqual(await parentless.boundingBox(), place)
    assert.equal(await parentless.getAttribute("aria-checked"), "true")
    assert.ok(
      await parentless.evaluate((element) => element === document.activeElement)
    )

    await page.keyboard.press("Space")
    await page.waitForURL(/\/josef-novotny\??$/)
    await page
      .locator("[data-tree]:not(:has([data-mark]))")
      .waitFor({ state: "attached" })
  })

  it("has marks that do not go under 14 px in a small tree", async (testContext) => {
    const page = await openTree(testContext, {
      id: "josef-novotny?parentless=marked",
    })
    assertNear(await readMark(page), 18, 0.5)
    for (const scale of [0.8, 0.67, 0.5, 0.33, 0.25]) {
      await findControl(page, "Oddálit").click()
      await waitForScale(page, scale)
    }
    assertNear(await readMark(page), 14, 0.5)
  })

  for (const { id, kind, widths } of [
    {
      id: "josef-novotny",
      kind: "without a former partner",
      widths: [768, 1050, 1111, 1112, 1280, 1660],
    },
    {
      id: "ruzena-hajkova",
      kind: "with one",
      // Its samples take another line under 842 px, and under 1186 px beside the panel.
      widths: [768, 840, 842, 1050, 1112, 1184, 1186, 1280, 1660, 1788, 1789],
    },
  ]) {
    it(`makes the legend as high as the page counts with, ${kind}`, async (testContext) => {
      const page = await openTree(testContext, {
        id: `${id}?parentless=marked`,
      })
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 })
        const { counted, height } = await page.evaluate(() => {
          const legend = document.querySelector("[data-tree-legend]")!
          const probe = document.createElement("div")
          probe.style.height = "var(--legend-height)"
          legend.after(probe)
          const counted = probe.offsetHeight
          probe.remove()
          return { counted, height: legend.getBoundingClientRect().height }
        })
        assert.equal(height, counted, `at ${width} px`)
      }
    })
  }

  it("works without a script", async (testContext) => {
    const page = await openTree(testContext, {
      id: "josef-novotny?ancestors=3",
    })
    const context = await page
      .context()
      .browser()!
      .newContext({ javaScriptEnabled: false })
    testContext.after(() => context.close())
    const plain = await context.newPage()
    await plain.goto(page.url())
    await plain.getByRole("switch", { name: "předci a potomci" }).click()
    await plain.waitForURL(/\?ancestors=3&lines=thin$/)
    assert.equal(await plain.locator('path[data-kind="direct"]').count(), 0)
  })
})