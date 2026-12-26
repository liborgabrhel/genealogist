import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  assertNear,
  drag,
  EMPTY,
  FATHER,
  findControl,
  findMiddle,
  findStatus,
  openTree,
  readTree,
  waitForScale,
  type Page,
} from "../../fake/open-tree.server.ts"

describe("moving a tree by the mouse", () => {
  it("drags it from an empty place and from a node, which does not open", async (testContext) => {
    const page = await openTree(testContext)
    const start = await readTree(page)

    await drag(page, EMPTY, { left: 120, top: 40 })
    assertNear((await readTree(page)).left, start.left - 120)
    assert.equal((await readTree(page)).top, 0)

    const father = await findMiddle(page, FATHER)
    await drag(page, father, { left: -150, top: 0 })
    assertNear((await readTree(page)).left, start.left + 30)
    await page.waitForTimeout(100)
    assert.equal(new URL(page.url()).pathname, "/tree/anna-novakova")
  })

  it("goes on outside the canvas and stops at the edge of the tree", async (testContext) => {
    const page = await openTree(testContext)
    await drag(page, EMPTY, { left: -890, top: -500 })
    const { left } = await readTree(page)
    const most = await page
      .locator("[data-tree]")
      .evaluate((canvas) => canvas.scrollWidth - canvas.clientWidth)
    assertNear(left, most)
  })

  it("opens a node when the hand hardly moves", async (testContext) => {
    const page = await openTree(testContext)
    await drag(page, await findMiddle(page, FATHER), { left: 2, top: 2 })
    await page.waitForURL("**/tree/josef-novotny")
    await page.waitForSelector("[data-is-anchor]:focus")
  })

  it("shows a hand only when the tree can move", async (testContext) => {
    const page = await openTree(testContext)
    const readCursor = () =>
      page
        .locator("[data-tree]")
        .evaluate((canvas) => getComputedStyle(canvas).cursor)
    assert.equal(await readCursor(), "grab")

    await page.mouse.move(EMPTY.left, EMPTY.top)
    await page.mouse.down()
    await page.mouse.move(EMPTY.left - 30, EMPTY.top)
    await page.waitForSelector("[data-is-held]")
    assert.equal(await readCursor(), "grabbing")
    await page.mouse.up()
    await page.waitForSelector("[data-is-held]", { state: "detached" })

    await page.setViewportSize({ width: 1920, height: 900 })
    await page.waitForSelector("[data-can-move]", { state: "detached" })
    assert.equal(await readCursor(), "auto")
  })

  it("moves down too once it is higher than the canvas", async (testContext) => {
    const page = await openTree(testContext)
    await findControl(page, "Přiblížit").click()
    await findControl(page, "Přiblížit").click()
    await waitForScale(page, 1.5)
    const { top } = await readTree(page)
    await drag(page, EMPTY, { left: 0, top: -60 })
    assertNear((await readTree(page)).top, top + 60)
  })
})

describe("a zoom while the mouse holds the tree", () => {
  it("does not make it jump, nor a click a drag", async (testContext) => {
    const page = await openTree(testContext)
    const place = await findMiddle(page, FATHER)
    const zoomIn = async () => {
      await page.keyboard.down("Control")
      await page.mouse.wheel(0, -100)
      await page.keyboard.up("Control")
      await page.waitForTimeout(100)
    }
    await page.mouse.move(place.left, place.top)
    await page.mouse.down()
    await page.mouse.move(place.left + 40, place.top)
    await zoomIn()
    const before = await findMiddle(page, FATHER)
    await page.mouse.move(place.left + 50, place.top)
    assertNear((await findMiddle(page, FATHER)).left, before.left)
    await page.mouse.move(place.left + 70, place.top)
    assertNear((await findMiddle(page, FATHER)).left, before.left + 20)
    await page.mouse.up()

    const after = await findMiddle(page, FATHER)
    await page.mouse.move(after.left, after.top)
    await page.mouse.down()
    await zoomIn()
    await page.mouse.move(after.left + 1, after.top)
    await page.mouse.up()
    await page.waitForURL("**/tree/josef-novotny")
  })
})

/** Two fingers in the middle of the tree move apart and then a little to the right. */
async function spreadFingers(page: Page) {
  const session = await page.context().newCDPSession(page)
  await session.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 5,
  })
  const touch = (type: "touchEnd" | "touchMove" | "touchStart", xs: number[]) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: xs.map((left, id) => ({ id, x: left, y: 720 })),
    })
  await touch("touchStart", [145, 245])
  for (const half of [55, 60, 65, 70, 75])
    await touch("touchMove", [195 - half, 195 + half])
  await touch("touchMove", [160, 310])
  await touch("touchEnd", [])
}

describe("a tree under the fingers", () => {
  it("zooms and moves by two of them, and the page does not zoom", async (testContext) => {
    const page = await openTree(testContext, { width: 390 })
    const start = await readTree(page)
    await spreadFingers(page)

    const { anchor, scale } = await readTree(page)
    assertNear(scale, 1.5, 0.01)
    assertNear(anchor.left, start.anchor.left * 1.5 + 40, 3)
    assert.equal(await page.evaluate(() => visualViewport!.scale), 1)
    await findStatus(page).getByText("Měřítko 150 %").waitFor()
  })

  it("leaves them to a page that is zoomed itself", async (testContext) => {
    const page = await openTree(testContext, { width: 390 })
    const session = await page.context().newCDPSession(page)
    await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1.5 })
    await page.waitForFunction(() => visualViewport!.scale === 1.5)
    await spreadFingers(page)
    assert.equal((await readTree(page)).scale, 1)
    assert.ok(await page.evaluate(() => visualViewport!.scale > 1.6))
  })

  it("has the row at the top of the window while the tree is there", async (testContext) => {
    const page = await openTree(testContext, { width: 390 })
    const row = page.locator("[data-tree-controls]")
    assert.equal((await row.boundingBox())!.height, 53)
    await page.evaluate(() => {
      const canvas = document.querySelector("[data-tree]")!
      scrollBy(0, canvas.getBoundingClientRect().top + 200)
    })
    assert.equal((await row.boundingBox())!.y, 0)
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    )
  })
})