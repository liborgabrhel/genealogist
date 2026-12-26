import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import {
  assertNear,
  FATHER,
  openTree,
  type Page,
  readTree,
} from "../../fake/open-tree.server.ts"

const findNode = (page: Page, name: RegExp) => page.getByRole("link", { name })

const readFocus = (page: Page) =>
  page.evaluate(() => document.activeElement!.querySelector("b")?.textContent)

/** Presses the keys one after another and says who has the focus after each. */
async function press(page: Page, ...keys: string[]) {
  const people: (string | undefined)[] = []
  for (const key of keys) {
    await page.keyboard.press(key)
    people.push(await readFocus(page))
  }
  return people
}

/** The place of whoever has the focus, from the edges of the canvas and of the window. */
const measureFocus = (page: Page) =>
  page.evaluate(() => {
    const canvas = document
      .querySelector("[data-tree]")!
      .getBoundingClientRect()
    const node = document.activeElement!.getBoundingClientRect()
    return {
      above: node.top,
      below: innerHeight - node.bottom,
      left: node.left - canvas.left,
      right: canvas.right - node.right,
    }
  })

/** How much of each way is seen, by the id its node leads to. */
const readWays = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-way]")]
      .filter(
        (way) => Number(getComputedStyle(way.firstElementChild!).opacity) > 0
      )
      .map((way) =>
        way.previousElementSibling!.getAttribute("href")!.split("/").at(-1)
      )
  )

const waitForWay = (page: Page, id: string) =>
  page.waitForFunction((expected) => {
    const way = document.querySelector(
      `[data-tree] a[href$="/${expected}"] + [data-way]`
    )!
    return [...way.children].every(
      (part) => getComputedStyle(part).opacity === "1"
    )
  }, id)

/** How a green line between the nodes is drawn. */
const readGreenLine = (page: Page) =>
  page
    .locator('[data-tree] path[data-kind="direct"]')
    .first()
    .evaluate((line) => {
      const { opacity, strokeWidth } = getComputedStyle(line)
      return {
        opacity: Number(opacity),
        thickness: Number.parseFloat(strokeWidth),
      }
    })

/** How far the canvas has gone to the left right after an arrow, before the next frame. */
const pressLeftAtOnce = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector("[data-tree]")!
    const start = canvas.scrollLeft
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        key: "ArrowLeft",
      })
    )
    return start - canvas.scrollLeft
  })

/**
 * Jumps with the pointer from one node to the next, touching nothing between them, and says at which the
 * green lines began to wait anew.
 */
async function jumpOver(page: Page, ...names: string[]) {
  const line = page.locator('[data-tree] path[data-kind="direct"]').first()
  const areNew: boolean[] = []
  for (const name of names) {
    const node = page
      .locator("[data-tree] a")
      .filter({ has: page.locator("b", { hasText: name }) })
    const box = (await node.boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 20)
    areNew.push(
      await line.evaluate((element) => {
        const [wait] = element.getAnimations()
        const isNew = wait !== undefined && wait.id !== "seen"
        if (wait !== undefined) wait.id = "seen"
        return isNew
      })
    )
  }
  return areNew
}

const focusAnchor = (page: Page) => page.locator("[data-is-anchor]").focus()

describe("walking the tree by the arrow keys", () => {
  it("goes to the relatives, whom a screen reader hears whole", async (testContext) => {
    const page = await openTree(testContext)
    await focusAnchor(page)
    assert.deepEqual(
      await press(page, "ArrowUp", "ArrowUp", "ArrowRight", "ArrowRight"),
      ["Josef Novotný", "Antonín Novotný", "Terezie Novotná", "Václav Dvořák"]
    )
    assert.deepEqual(await press(page, "ArrowDown", "ArrowDown", "ArrowDown"), [
      "Marie Novotná",
      "Anna Nováková",
      "Petr Novák",
    ])
    await press(page, "ArrowUp", "ArrowUp")
    assert.ok(
      await findNode(page, FATHER).evaluate(
        (node) => node === document.activeElement
      )
    )
  })

  it("opens by Enter what a click opens", async (testContext) => {
    const page = await openTree(testContext)
    await focusAnchor(page)
    await press(page, "ArrowUp")
    await page.keyboard.press("Enter")
    await page.waitForURL(/\/tree\/josef-novotny/)
    await page.locator("[data-is-anchor]", { hasText: "Josef" }).waitFor()
    await focusAnchor(page)
    await page.keyboard.press("Enter")
    await page.waitForURL(/\/persons\/josef-novotny/)
  })

  it("moves nothing at the edge and leaves the browser its own shortcuts", async (testContext) => {
    const page = await openTree(testContext)
    await page.setViewportSize({ width: 1280, height: 500 })
    await focusAnchor(page)
    await press(page, "ArrowUp", "ArrowUp")
    await page.waitForTimeout(250)
    const read = async () => ({
      page: await page.evaluate(() => scrollY),
      tree: await readTree(page),
    })
    const before = await read()
    assert.deepEqual(await press(page, "ArrowUp", "ArrowLeft"), [
      "Antonín Novotný",
      "Antonín Novotný",
    ])
    await page.waitForTimeout(250)
    assert.deepEqual(await read(), before)
    assert.deepEqual(await press(page, "Control+ArrowRight"), [
      "Antonín Novotný",
    ])

    // Under a child there is the rest of the page to scroll to.
    await press(page, "ArrowDown", "ArrowDown", "ArrowDown")
    await page.waitForTimeout(250)
    const { page: scrolled } = await read()
    assert.deepEqual(await press(page, "ArrowDown"), ["Petr Novák"])
    await page.waitForTimeout(250)
    assert.equal((await read()).page, scrolled)
    const room = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight - scrollY
    )
    assert.ok(room > 40, `${room}`)
  })

  it("brings the whole of the next node into the canvas and the window", async (testContext) => {
    const page = await openTree(testContext, { width: 390 })
    await page.setViewportSize({ width: 390, height: 500 })
    await focusAnchor(page)
    for (const keys of [
      ["ArrowLeft", "ArrowLeft", "ArrowLeft"],
      ["ArrowUp", "ArrowUp", "ArrowRight", "ArrowRight"],
      ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowRight"],
    ]) {
      await press(page, ...keys)
      await page.waitForTimeout(300)
      const { above, below, left, right } = await measureFocus(page)
      assert.ok(left > 22 && right > 22, `${left} and ${right} in the canvas`)
      assert.ok(above > 14 && below > 14, `${above} and ${below} in the window`)
    }
  })

  it("glides there, or goes at once for whoever wants less motion", async (testContext) => {
    const page = await openTree(testContext, { width: 390 })
    await focusAnchor(page)
    const { left } = await readTree(page)
    assertNear(await pressLeftAtOnce(page), 0)
    await page.waitForTimeout(300)
    assert.ok((await readTree(page)).left < left - 50)

    await page.emulateMedia({ reducedMotion: "reduce" })
    assert.ok((await pressLeftAtOnce(page)) > 50)
  })
})

describe("the way to the person in the middle", () => {
  it("is seen after a while over a node and goes with the pointer", async (testContext) => {
    const page = await openTree(testContext)
    await findNode(page, FATHER).hover()
    await page.waitForTimeout(100)
    assert.deepEqual(await readWays(page), [])
    await waitForWay(page, "josef-novotny")
    assert.deepEqual(await readWays(page), ["josef-novotny"])
    assertNear((await readGreenLine(page)).opacity, 0, 0.01)

    await page.mouse.move(2, 2)
    await page.waitForTimeout(250)
    assert.deepEqual(await readWays(page), [])
    assert.equal((await readGreenLine(page)).opacity, 1)
  })

  it("follows the keyboard, but the pointer goes first", async (testContext) => {
    const page = await openTree(testContext)
    await focusAnchor(page)
    await press(page, "ArrowDown")
    await waitForWay(page, "petr-novak")
    await findNode(page, FATHER).hover()
    await waitForWay(page, "josef-novotny")
    await page.waitForTimeout(200)
    assert.deepEqual(await readWays(page), ["josef-novotny"])
  })

  it("waits anew at each node, and so do the lines beside it", async (testContext) => {
    const page = await openTree(testContext)
    assert.deepEqual(
      await jumpOver(
        page,
        "Josef Novotný",
        "Marie Novotná",
        "Václav Dvořák",
        "Marie Novotná"
      ),
      [true, true, true, true]
    )
  })

  it("waits anew over an empty place too", async (testContext) => {
    const man = { gender: "male", isAlive: false, lastName: "Král" } as const
    const page = await openTree(testContext, {
      archive: {
        ...MARRIED_PAIR,
        events: [],
        persons: [
          { ...man, key: "first", firstName: "První", parents: [] },
          { ...man, key: "second", firstName: "Druhý", parents: [] },
          { ...man, key: "father", firstName: "Otec", parents: ["first"] },
          { ...man, key: "other", firstName: "Jiný", parents: ["second"] },
          {
            ...man,
            key: "child",
            firstName: "Syn",
            parents: ["father", "other"],
          },
        ],
        relationships: [],
      },
      id: "child",
      width: 1680,
    })
    assert.equal(await page.locator("li[data-is-empty]").count(), 2)
    assert.deepEqual(await jumpOver(page, "První Král", "Druhý Král"), [
      true,
      true,
    ])
  })

  it("is not there from the anchor nor from a sibling of nobody", async (testContext) => {
    const page = await openTree(testContext, {
      archive: {
        ...MARRIED_PAIR,
        relationships: [["adam-kral", "sibling", "berta-kralova"]],
      },
      id: "adam-kral",
    })
    const line = page.locator("[data-tree] [data-way]")
    assert.equal(await line.count(), 0)
  })

  it("stays as thick in a small tree, and the green lines too", async (testContext) => {
    const page = await openTree(testContext)
    await focusAnchor(page)
    await press(page, "ArrowDown")
    await waitForWay(page, "petr-novak")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.keyboard.press("-")
    const { scale } = await readTree(page)
    assert.ok(scale < 1)
    const way = await page
      .locator("[data-way] path")
      .first()
      .evaluate((line) => Number.parseFloat(getComputedStyle(line).strokeWidth))
    assertNear(way * scale, 4, 0.1)
    assertNear((await readGreenLine(page)).thickness * scale, 2.5, 0.1)
  })
})