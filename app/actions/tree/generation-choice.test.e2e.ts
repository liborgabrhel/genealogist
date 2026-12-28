import * as assert from "remix/assert"
import { describe, it, type TestContext } from "remix/test"

import { createLargeArchive } from "../../fake/large-archive.ts"
import {
  assertNear,
  findStatus,
  openTree,
  type Page,
  readTree,
} from "../../fake/open-tree.server.ts"

const openLargeTree = (
  testContext: TestContext,
  { id = "person-2-0", query = "", width = 1280 } = {}
) =>
  openTree(testContext, {
    archive: createLargeArchive(),
    id: `${id}${query}`,
    width,
  })

/** Presses a number and waits until the tree has come to rest. */
async function choose(page: Page, name: string) {
  await page.getByRole("link", { name }).click()
  await findStatus(page).filter({ hasText: name }).waitFor()
  await waitForRest(page)
}

const waitForRest = (page: Page) =>
  page.evaluate(async () => {
    const canvas = document.querySelector("[data-tree]")!
    let top: number
    do {
      top = canvas.scrollTop
      await new Promise((resolve) => setTimeout(resolve, 150))
    } while (canvas.scrollTop !== top)
  })

const readFocus = (page: Page) =>
  page.evaluate(() => document.activeElement!.getAttribute("aria-label"))

/** How far under the edge of the canvas the highest and the lowest node end. */
const readEdges = (page: Page) =>
  page.evaluate(() => {
    const canvas = document
      .querySelector("[data-tree]")!
      .getBoundingClientRect()
    const nodes = [...document.querySelectorAll("[data-place]")].map((node) =>
      node.getBoundingClientRect()
    )
    return {
      over: canvas.top - Math.min(...nodes.map(({ top }) => top)),
      under: Math.max(...nodes.map(({ bottom }) => bottom)) - canvas.bottom,
    }
  })

describe("the choice of generations", () => {
  it("glides to a new generation and keeps the focus and the page", async (testContext) => {
    const page = await openLargeTree(testContext, { query: "?ancestors=3" })
    const before = await readTree(page)

    await choose(page, "Potomci, nejvýš 3 generace")
    assert.ok((await readEdges(page)).under < 0)
    assertNear((await readTree(page)).anchor.left, before.anchor.left)
    assert.equal(await page.evaluate(() => scrollY), 0)
    assert.equal(await readFocus(page), "Potomci, nejvýš 3 generace")
    assert.match(
      (await findStatus(page).textContent())!,
      /^Potomci, nejvýš 3 generace\. V rodokmenu \d+ z 248 osob\.$/
    )
  })

  it("goes to the farthest of several new generations", async (testContext) => {
    const page = await openLargeTree(testContext, { id: "person-4-0" })
    const tops = await page.evaluate(async () => {
      const canvas = document.querySelector("[data-tree]")!
      const read: number[] = []
      canvas.addEventListener("scroll", () => read.push(canvas.scrollTop))
      document
        .querySelector<HTMLElement>('[aria-label="Předci, nejvýš 4 generace"]')!
        .click()
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return read
    })
    // It glides, and does not jump.
    assert.ok(tops.length > 5, `${tops.length}`)
    assert.equal(tops.at(-1), 0)
    assert.ok((await readEdges(page)).over < 0)
  })

  it("leaves the person where they are when a generation goes", async (testContext) => {
    const page = await openLargeTree(testContext, {
      query: "?ancestors=4&descendants=3",
    })
    const top = () =>
      page.evaluate(
        () =>
          document.querySelector("[data-is-anchor]")!.getBoundingClientRect()
            .top
      )
    const before = await top()
    await choose(page, "Předci, nejvýš 3 generace")
    assertNear(await top(), before)
  })

  it("moves nobody to the side in a tree narrower than the canvas", async (testContext) => {
    // With one recorded parent the older generation makes the tree wider on the left only.
    const page = await openTree(testContext, { id: "vaclav-dvorak" })
    const findLeft = async () => (await readTree(page)).anchor.left
    assertNear(await findLeft(), 0)
    await choose(page, "Předci, nejvýš 1 generace")
    assertNear(await findLeft(), 0)
  })

  it("comes back with the history", async (testContext) => {
    const page = await openLargeTree(testContext)
    await choose(page, "Předci, nejvýš 3 generace")
    await page.goBack()

    await page
      .locator('a[aria-current="true"][aria-label="Předci, nejvýš 2 generace"]')
      .waitFor()
    assert.doesNotMatch(page.url(), /ancestors/)
  })

  it("has a row of its own in a narrow canvas and leaves with the page", async (testContext) => {
    for (const width of [768, 700, 390, 320]) {
      const page = await openLargeTree(testContext, { width })
      const isWider = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth
      )
      assert.ok(!isWider, `${width}`)
      const choice = page.getByRole("group", { name: "Potomci" })
      const controls = page.locator("[data-tree-controls]")
      const { height, y } = (await choice.boundingBox())!
      assert.ok(y + height <= (await controls.boundingBox())!.y, `${width}`)

      await page.evaluate(() => scrollTo({ behavior: "instant", top: 700 }))
      assert.ok((await choice.boundingBox())!.y < 0, `${width}`)
      assert.ok((await controls.boundingBox())!.y >= 0, `${width}`)
    }
  })

  it("leaves the edge together with the row it lies over", async (testContext) => {
    // The panel is under the tree.
    const page = await openLargeTree(testContext, { width: 1024 })
    const choice = page.getByRole("group", { name: "Potomci" })
    const controls = page.locator("[data-tree-controls]")
    const readTops = async () => [
      (await controls.boundingBox())!.y,
      (await choice.boundingBox())!.y - 8,
    ]
    const [top, choiceTop] = await readTops()
    assertNear(choiceTop!, top!)

    // The end of the tree is in the middle of the row.
    await page.evaluate(() => {
      const { bottom } = document
        .querySelector("[data-tree]")!
        .getBoundingClientRect()
      scrollTo({ behavior: "instant", top: bottom - 65 - 25 })
    })
    const [left, choiceLeft] = await readTops()
    assertNear(left!, 65 - 24)
    assertNear(choiceLeft!, left!)
  })

  it("says both sides when a link changes them", async (testContext) => {
    const page = await openLargeTree(testContext, {
      query: "?ancestors=3&descendants=2",
    })
    await page.getByRole("link", { name: /^Rodokmen/ }).click()
    await findStatus(page).filter({ hasText: "Předci" }).waitFor()
    assert.match(
      (await findStatus(page).textContent())!,
      /^Předci, nejvýš 2 generace\. Potomci, nejvýš 1 generace\. V rodokmenu /
    )
  })
})

describe("the scrollbar of a tree", () => {
  const RANGE = "?ancestors=4&descendants=3"
  const findRail = (page: Page) => page.locator("[data-tree-rail] > div")

  it("is there only when the tree is higher than the canvas", async (testContext) => {
    const low = await openLargeTree(testContext)
    assert.equal(await findRail(low).count(), 0)

    const high = await openLargeTree(testContext, { query: RANGE })
    const rail = (await findRail(high).boundingBox())!
    const canvas = (await high.locator("[data-tree]").boundingBox())!
    assertNear(rail.y, canvas.y)
    assertNear(rail.x + rail.width, canvas.x + canvas.width)
    assert.ok(rail.height <= canvas.height)
  })

  it("moves the tree by a drag and by a press beside its thumb", async (testContext) => {
    const page = await openLargeTree(testContext, { query: RANGE })
    const rail = (await findRail(page).boundingBox())!
    const left = rail.x + rail.width / 2
    const thumb = (await findRail(page).locator("span").boundingBox())!
    await page.mouse.move(left, thumb.y + 20)
    await page.mouse.down()
    await page.mouse.move(left, thumb.y - 900, { steps: 4 })
    await page.mouse.up()
    assert.equal((await readTree(page)).top, 0)

    await page.mouse.click(left, rail.y + rail.height - 4)
    assert.ok((await readTree(page)).top > 200)
    assert.equal(await page.evaluate(() => scrollY), 0)
  })

  it("ends a glide that would take its move back", async (testContext) => {
    const page = await openLargeTree(testContext, { query: RANGE })
    const top = await page.evaluate(async () => {
      const canvas = document.querySelector("[data-tree]")!
      const rail = document.querySelector("[data-tree-rail] > div")!
      canvas.scrollTop = 0
      await new Promise((resolve) => setTimeout(resolve, 100))
      const centre = [
        ...document.querySelectorAll<HTMLElement>(
          "[data-tree-controls] button"
        ),
      ].at(-1)!
      centre.click()
      await new Promise((resolve) => setTimeout(resolve, 60))
      const { bottom } = rail.getBoundingClientRect()
      rail.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, clientY: bottom - 2 })
      )
      const pressed = canvas.scrollTop
      await new Promise((resolve) => setTimeout(resolve, 600))
      return { pressed, rested: canvas.scrollTop }
    })
    assert.ok(top.pressed > 0)
    assert.equal(top.rested, top.pressed)
  })

  it("leaves the wheel to the page", async (testContext) => {
    const page = await openLargeTree(testContext, { query: RANGE })
    const { top } = await readTree(page)
    const rail = (await findRail(page).boundingBox())!
    await page.mouse.move(rail.x + 7, rail.y + 100)
    await page.mouse.wheel(0, 200)
    await page.waitForFunction(() => scrollY > 0)
    assert.equal((await readTree(page)).top, top)
  })
})

describe("one finger", () => {
  it("can move a tree higher than the canvas, and the page past its edge", async (testContext) => {
    const page = await openLargeTree(testContext)
    const context = await page
      .context()
      .browser()!
      .newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { height: 844, width: 390 },
      })
    testContext.after(() => context.close())
    const phone = await context.newPage()
    await phone.goto(`${page.url()}?ancestors=4&descendants=3`, {
      waitUntil: "networkidle",
    })
    const canvas = phone.locator("[data-tree]")
    await canvas.evaluate((element) =>
      element.scrollIntoView({ behavior: "instant", block: "end" })
    )
    const client = await context.newCDPSession(phone)
    const box = (await canvas.boundingBox())!
    const left = Math.round(box.x + box.width / 2)
    // Step by step, because a gesture the browser times itself loses a part of its way on a busy computer.
    const swipe = async (distance: number) => {
      const touch = (type: "touchMove" | "touchStart", top: number) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: [{ x: left, y: top }],
        })
      await touch("touchStart", 500)
      for (let step = 1; step <= 10; step += 1) {
        await touch("touchMove", 500 + (distance / 10) * step)
      }
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      })
    }
    const read = async () => ({
      page: await phone.evaluate(() => scrollY),
      tree: (await readTree(phone)).top,
    })

    const before = await read()
    await swipe(-150)
    await phone.waitForFunction(
      (top) => document.querySelector("[data-tree]")!.scrollTop > top + 50,
      before.tree
    )
    assert.equal((await read()).page, before.page)

    // A gesture that starts before the edge ends at it, and only the next one scrolls the page.
    for (let count = 0; count < 6; count += 1) await swipe(250)
    await phone.waitForFunction(
      (top) =>
        document.querySelector("[data-tree]")!.scrollTop === 0 && scrollY < top,
      before.page
    )
  })
})