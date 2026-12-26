import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { type TestContext } from "remix/test"

import { createFakeGenealogist } from "./fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "./novotny-family.ts"

/* What the browser tests of a tree that is moved and zoomed have in common. */

export type Page = Awaited<ReturnType<TestContext["serve"]>>
export type Place = { left: number; top: number }

export async function openTree(
  testContext: TestContext,
  { archive = NOVOTNY_FAMILY, id = "anna-novakova", width = 1280 } = {}
) {
  const app = await createFakeGenealogist(archive, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`/tree/${id}`, { waitUntil: "networkidle" })
  return page
}

/** Where the tree is and how large; the places are from the middle of the canvas. */
export const readTree = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLElement>("[data-tree]")!
    const box = canvas.getBoundingClientRect()
    const anchor = document
      .querySelector("[data-is-anchor]")!
      .getBoundingClientRect()
    return {
      anchor: {
        left: anchor.x + anchor.width / 2 - box.x - box.width / 2,
        top: anchor.y + anchor.height / 2 - box.y - box.height / 2,
      },
      height: box.height,
      left: canvas.scrollLeft,
      scale: Number(canvas.style.getPropertyValue("--tree-scale")),
      top: canvas.scrollTop,
    }
  })

export const findControl = (page: Page, name: RegExp | string) =>
  page
    .getByRole("group", { name: "Zobrazení rodokmenu" })
    .getByRole("button", { name })

export const findStatus = (page: Page) =>
  page.getByRole("group", { name: "Zobrazení rodokmenu" }).getByRole("status")

export const waitForScale = (page: Page, scale: number) =>
  page.waitForFunction(
    (expected) =>
      document
        .querySelector<HTMLElement>("[data-tree]")!
        .style.getPropertyValue("--tree-scale") === expected,
    String(scale)
  )

export const isDone = async (page: Page, name: RegExp | string) =>
  (await findControl(page, name).getAttribute("aria-disabled")) === "true"

/** Waits until _Vycentrovat_ has nothing to do. */
export const waitForCentre = (page: Page) =>
  findControl(page, /^Vycentrovat/)
    .and(page.locator('[aria-disabled="true"]'))
    .waitFor()

export async function drag(page: Page, from: Place, by: Place) {
  await page.mouse.move(from.left, from.top)
  await page.mouse.down()
  await page.mouse.move(from.left + by.left / 2, from.top + by.top / 2)
  await page.mouse.move(from.left + by.left, from.top + by.top)
  await page.mouse.up()
}

export async function findMiddle(page: Page, name: RegExp): Promise<Place> {
  const box = await page.getByRole("link", { name }).boundingBox()
  return {
    left: box!.x + box!.width / 2,
    top: box!.y + box!.height / 2,
  }
}

export function assertNear(actual: number, expected: number, tolerance = 1.5) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not near ${expected}`
  )
}

/** A node of the tree of Anna Nováková. */
export const FATHER = /^Josef Novotný, otec,/
/** A place of the canvas with nobody in it. */
export const EMPTY = { left: 900, top: 600 }