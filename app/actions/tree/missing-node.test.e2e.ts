import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import {
  assertNear,
  drag,
  findMiddle,
  openTree,
  type Page,
} from "../../fake/open-tree.server.ts"

/** The place beside Václav Dvořák, among the grandparents of Anna Nováková. */
const BESIDE_VACLAV = "Přidat dalšího rodiče k osobě Marie Novotná"
const FIRST = "Přidat rodiče k osobě B. Dvořák, první ze dvou odkazů"
const SECOND = "Přidat rodiče k osobě B. Dvořák, druhý ze dvou odkazů"

const findPlace = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true })

const waitForFocus = (page: Page, selector: string) =>
  page.waitForFunction(
    (expected) => document.activeElement?.matches(expected),
    selector
  )

const waitForForm = (page: Page) => page.locator("#page-dialog:modal").waitFor()

async function saveNewParent(page: Page, firstName: string) {
  await page.getByRole("switch", { name: "Nová osoba" }).check()
  await page.locator('[name="firstName"]').fill(firstName)
  await page.locator('[name="lastName"]').fill("Zkušební")
  await page.getByRole("button", { name: "Uložit", exact: true }).click()
  await page.getByText("Uloženo — ").waitFor()
  await page
    .locator("[data-tree]")
    .getByRole("link", { name: new RegExp(`^${firstName} Zkušební`) })
    .waitFor()
}

describe("an empty place in a tree", () => {
  it("is come to by the arrows, asks who the parent is and gets the focus back", async (testContext) => {
    const page = await openTree(testContext)
    await page.locator("[data-is-anchor]").focus()
    for (const key of ["ArrowUp", "ArrowRight", "ArrowUp", "ArrowRight"]) {
      await page.keyboard.press(key)
    }
    await waitForFocus(page, "[data-is-missing]")
    await page.keyboard.press("ArrowUp")
    await waitForFocus(page, "[data-is-missing]")

    await page.keyboard.press("Enter")
    await waitForForm(page)
    await waitForFocus(page, "[role=combobox]")
    assert.ok(await page.locator('[name="role"][value="parent"]').isChecked())
    assert.equal(await page.locator("[popover]:popover-open").count(), 0)
    await page
      .getByRole("group", {
        name: "Druhá osoba",
        description: "rodič osoby Marie Novotná",
      })
      .waitFor()

    // Nobody has written anything, so nothing is asked.
    await page.keyboard.press("Escape")
    await waitForFocus(page, "[data-is-missing]")
    assert.equal(new URL(page.url()).pathname, "/tree/anna-novakova")
    assert.equal(await page.locator("dialog:modal").count(), 0)
  })

  it("offers everybody who fits once", async (testContext) => {
    const page = await openTree(testContext)
    await findPlace(page, BESIDE_VACLAV).click()
    await waitForForm(page)
    const omitted = page.locator(
      'select[name="relative"] option[value="vaclav-dvorak"]'
    )
    await omitted.waitFor({ state: "detached" })
    const ids = await page
      .locator('select[name="relative"] option')
      .evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value)
      )
    assert.deepEqual(ids, [...new Set(ids)])
  })

  it("is filled in the same tree, and the focus goes to the child", async (testContext) => {
    const page = await openTree(testContext)
    await findPlace(page, BESIDE_VACLAV).click()
    await waitForForm(page)
    await saveNewParent(page, "Ludmila")
    await waitForFocus(page, "#tree-parent-marie-novotna")
    assert.equal(new URL(page.url()).pathname, "/tree/anna-novakova")
    assert.equal(await page.locator("[data-is-missing]").count(), 0)
  })

  it("leaves the focus to the other place, and then to the child", async (testContext) => {
    const page = await openTree(testContext, { id: "b-dvorak" })
    await findPlace(page, SECOND).click()
    await waitForForm(page)
    await page.keyboard.press("Escape")
    await waitForFocus(page, '[data-opener$="second"]')

    await findPlace(page, FIRST).click()
    await waitForForm(page)
    await saveNewParent(page, "Ludmila")
    await waitForFocus(page, "[data-is-missing]")

    await page.keyboard.press("Enter")
    await waitForForm(page)
    await saveNewParent(page, "Bořivoj")
    await waitForFocus(page, "#tree-anchor")
  })

  it("leaves the person in the middle there when a generation comes over them", async (testContext) => {
    const page = await openTree(testContext, { id: "b-dvorak", width: 600 })
    await page.setViewportSize({ width: 600, height: 700 })
    await page.evaluate(() => scrollTo(0, 150))
    const measureTop = async () =>
      (await page.locator("#tree-anchor").boundingBox())!.y
    const top = await measureTop()

    await findPlace(page, FIRST).click()
    await waitForForm(page)
    await saveNewParent(page, "Ludmila")
    await waitForFocus(page, "[data-is-missing]")
    assertNear(await measureTop(), top)
  })

  it("brings the node that gets the focus into sight after a press too", async (testContext) => {
    const page = await openTree(testContext, { width: 400 })
    const place = findPlace(page, BESIDE_VACLAV)
    await page.locator("[data-tree]").evaluate((canvas) => {
      canvas.scrollLeft = canvas.scrollWidth
    })
    await place.click()
    await waitForForm(page)
    await saveNewParent(page, "Ludmila")
    await waitForFocus(page, "#tree-parent-marie-novotna")
    const node = (await page
      .locator("#tree-parent-marie-novotna")
      .boundingBox())!
    const canvas = (await page.locator("[data-tree]").boundingBox())!
    assert.ok(node.x >= canvas.x, `${node.x}`)
    assert.ok(node.x + node.width <= canvas.x + canvas.width)
  })

  it("leaves the page where it is when the window gets the focus back", async (testContext) => {
    const page = await openTree(testContext, { id: "b-dvorak", width: 600 })
    await findPlace(page, FIRST).click()
    await waitForForm(page)
    await page.locator("a[data-dialog-close]").first().click()
    await waitForFocus(page, "[data-is-missing]")
    await page.setViewportSize({ width: 600, height: 400 })
    const { by, nodeBottom } = await page.evaluate(() => {
      scrollTo(0, document.documentElement.scrollHeight)
      const start = scrollY
      const node = document.activeElement!
      const { bottom } = node.getBoundingClientRect()
      // What the browser sends when somebody goes to another window and comes back.
      node.dispatchEvent(new FocusEvent("focusout", { bubbles: true }))
      node.dispatchEvent(new FocusEvent("focusin", { bubbles: true }))
      return { by: scrollY - start, nodeBottom: bottom }
    })
    assert.ok(nodeBottom < 0, "The place is still in the window")
    assert.equal(by, 0)
  })

  it("does not open when the tree is dragged by it", async (testContext) => {
    const page = await openTree(testContext, { width: 1680 })
    const place = await findMiddle(page, new RegExp(BESIDE_VACLAV))
    await drag(page, place, { left: -150, top: 0 })
    await page.waitForTimeout(100)
    assert.equal(new URL(page.url()).pathname, "/tree/anna-novakova")
  })

  it("starts at the first name when nobody else is in the archive", async (testContext) => {
    const page = await openTree(testContext, {
      archive: {
        ...MARRIED_PAIR,
        events: [],
        persons: MARRIED_PAIR.persons.slice(0, 1),
        relationships: [],
      },
      id: "adam-kral",
    })
    await page.locator("[data-is-missing]").first().click()
    await waitForForm(page)
    await waitForFocus(page, '[name="firstName"]')
  })

  it("starts at the switch when nobody is left to be a parent", async (testContext) => {
    const [adam, berta] = MARRIED_PAIR.persons
    const page = await openTree(testContext, {
      archive: {
        ...MARRIED_PAIR,
        events: [],
        persons: [adam!, { ...berta!, parents: ["adam-kral"] }],
        relationships: [],
      },
      id: "berta-kralova",
    })
    await findPlace(page, "Přidat dalšího rodiče k osobě Berta Králová").click()
    await waitForForm(page)
    await waitForFocus(page, "[role=switch]")
  })

  it("starts at the role by touch, where a field would bring out the keyboard", async (testContext) => {
    const page = await openTree(testContext)
    const { origin } = new URL(page.url())
    const context = await page
      .context()
      .browser()!
      .newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 390, height: 844 },
      })
    testContext.after(() => context.close())
    const phone = await context.newPage()
    await phone.goto(`${origin}/tree/b-dvorak`, { waitUntil: "networkidle" })
    await findPlace(phone, FIRST).tap()
    await waitForForm(phone)
    await waitForFocus(phone, '[name="role"][value="parent"]')
    await phone.waitForTimeout(100)
    await waitForFocus(phone, '[name="role"][value="parent"]')
  })
})