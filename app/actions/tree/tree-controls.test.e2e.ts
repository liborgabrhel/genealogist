import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import {
  assertNear,
  drag,
  EMPTY,
  FATHER,
  findControl,
  findMiddle,
  findStatus,
  isDone,
  openTree,
  type Page,
  readTree,
  waitForCentre,
  waitForScale,
} from "../../fake/open-tree.server.ts"

describe("the scale of a tree", () => {
  it("changes by the buttons, around the middle, to the ends of the range", async (testContext) => {
    const page = await openTree(testContext)
    const start = await readTree(page)
    assert.ok(await isDone(page, /^Měřítko 100/))

    await findControl(page, "Přiblížit").click()
    await waitForScale(page, 1.25)
    const larger = await readTree(page)
    assert.equal(larger.height, start.height)
    assertNear(larger.anchor.left, start.anchor.left * 1.25)
    assertNear(larger.anchor.top, start.anchor.top * 1.25)
    await findStatus(page).getByText("Měřítko 125 %").waitFor()

    for (const scale of [1.5, 2]) {
      await findControl(page, "Přiblížit").click()
      await waitForScale(page, scale)
    }
    assert.ok(await isDone(page, "Přiblížit"))
    await findControl(page, "Přiblížit").press("Enter")
    assert.equal((await readTree(page)).scale, 2)

    await findControl(page, /^Měřítko 200 %, nastavit na 100 %$/).click()
    await waitForScale(page, 1)
    for (const scale of [0.8, 0.67, 0.5, 0.33, 0.25]) {
      await findControl(page, "Oddálit").click()
      await waitForScale(page, scale)
    }
    assert.ok(await isDone(page, "Oddálit"))
    assert.equal((await readTree(page)).height, start.height)
  })

  it("counts quick presses from where the tree is going", async (testContext) => {
    const page = await openTree(testContext)
    await findControl(page, "Oddálit").evaluate((button: HTMLElement) => {
      for (let press = 0; press < 3; press++) button.click()
    })
    await waitForScale(page, 0.5)
  })

  it("changes by a wheel with Ctrl around the pointer; alone it scrolls the page", async (testContext) => {
    const page = await openTree(testContext)
    const place = await findMiddle(page, FATHER)
    await page.mouse.move(place.left, place.top)

    await page.mouse.wheel(0, 120)
    await page.waitForFunction(() => scrollY > 0)
    assert.equal((await readTree(page)).scale, 1)
    await page.evaluate(() => scrollTo(0, 0))

    await page.keyboard.down("Control")
    await page.mouse.wheel(0, -100)
    await page.keyboard.up("Control")
    await page.waitForFunction(
      () =>
        document
          .querySelector<HTMLElement>("[data-tree]")!
          .style.getPropertyValue("--tree-scale") !== "1"
    )
    const { scale } = await readTree(page)
    assert.ok(scale > 1.1 && scale < 1.25)
    const moved = await findMiddle(page, FATHER)
    assertNear(moved.left, place.left)
    assertNear(moved.top, place.top)
    assert.equal(await page.evaluate(() => visualViewport!.scale), 1)
    await findStatus(page).getByText("Měřítko 119 %").waitFor()
  })

  it("stays for the next person, a reload and under a dialog", async (testContext) => {
    const page = await openTree(testContext)
    await findControl(page, "Oddálit").click()
    await waitForScale(page, 0.8)

    await page.getByRole("link", { name: "Upravit osobu" }).click()
    await page.getByRole("dialog").waitFor()
    assert.equal((await readTree(page)).scale, 0.8)
    await page.goBack()
    await page.getByRole("dialog").waitFor({ state: "detached" })

    await page.getByRole("link", { name: FATHER }).click()
    await page.waitForURL("**/tree/josef-novotny")
    await page.waitForSelector("[data-is-anchor]:focus")
    assert.equal((await readTree(page)).scale, 0.8)
    assertNear((await readTree(page)).anchor.left, 0)
    assert.ok(await isDone(page, /^Vycentrovat/))

    await page.reload({ waitUntil: "networkidle" })
    assert.equal((await readTree(page)).scale, 0.8)
    assert.ok(await findControl(page, /^Měřítko 80/).isVisible())
  })

  it("keeps a moved tree as it is under a dialog and after it", async (testContext) => {
    const page = await openTree(testContext)
    await findControl(page, "Přiblížit").click()
    await waitForScale(page, 1.25)
    await drag(page, EMPTY, { left: 90, top: -30 })
    const before = await readTree(page)

    await page.getByRole("link", { name: "Upravit osobu" }).click()
    await page.getByRole("dialog").waitFor()
    assert.deepEqual(await readTree(page), before)
    await page.getByRole("link", { name: "Zrušit" }).click()
    await page.getByRole("dialog").waitFor({ state: "detached" })
    assert.deepEqual(await readTree(page), before)
    // No press gets through while the page fades.
    await page.waitForTimeout(400)
    await drag(page, EMPTY, { left: -50, top: 0 })
    assertNear((await readTree(page)).left, before.left + 50)
  })
})

describe("the scale of another tab", () => {
  it("comes with the next person, not under a dialog", async (testContext) => {
    const page = await openTree(testContext)
    await findControl(page, "Oddálit").click()
    await waitForScale(page, 0.8)
    const before = await readTree(page)
    await page
      .context()
      .addCookies([
        { name: "genealogist-tree-scale", value: "1.5", url: page.url() },
      ])
    await page.getByRole("link", { name: "Upravit osobu" }).click()
    await page.getByRole("dialog").waitFor()
    assert.deepEqual(await readTree(page), before)
    await page.getByRole("link", { name: "Zrušit" }).click()
    await page.getByRole("dialog").waitFor({ state: "detached" })
    assert.deepEqual(await readTree(page), before)

    await page.getByRole("link", { name: FATHER }).click()
    await findControl(page, /^Měřítko 150/).waitFor()
    assert.equal((await readTree(page)).scale, 1.5)
  })
})

describe("a tree with somebody new", () => {
  async function addRelative(page: Page, roles: string[], name: string) {
    await page.getByRole("link", { name: /^Přidat vztah/ }).click()
    await page.locator("#page-dialog:modal").waitFor()
    for (const role of roles) {
      await page.getByRole("radio", { name: role }).first().check()
    }
    const field = page.getByRole("combobox", { name: "Druhá osoba" })
    await field.fill(name)
    await field.press("Enter")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.locator("[data-tree] a", { hasText: name }).waitFor()
  }

  it("keeps the person in the middle there", async (testContext) => {
    const page = await openTree(testContext, { id: "petr-novak" })
    await addRelative(page, ["Sourozenec"], "Vilém Kučera")
    assertNear((await readTree(page)).anchor.left, 0)
    assert.ok(await isDone(page, /^Vycentrovat/))
  })

  it("keeps a moved tree in its place and knows the new middle", async (testContext) => {
    const page = await openTree(testContext, { id: "petr-novak", width: 1112 })
    await findControl(page, "Přiblížit").click()
    await waitForScale(page, 1.25)
    await drag(page, EMPTY, { left: -60, top: 0 })
    const before = await readTree(page)
    await addRelative(page, ["Sourozenec"], "Vilém Kučera")
    const after = await readTree(page)
    assertNear(after.anchor.left, before.anchor.left)
    assert.ok(after.left > before.left + 50)

    await page.waitForTimeout(400)
    await findControl(page, /^Vycentrovat/).click()
    await waitForCentre(page)
    assertNear((await readTree(page)).anchor.left, 0)
  })

  it("keeps them there when the tree is as large as it was", async (testContext) => {
    const children = ["a", "b", "c", "d"].map((key) => ({
      key,
      firstName: key,
      lastName: "Králová",
      isAlive: true,
      parents: ["adam-kral", "berta-kralova"],
    }))
    const page = await openTree(testContext, {
      archive: {
        ...MARRIED_PAIR,
        persons: [...MARRIED_PAIR.persons, ...children],
        relationships: [],
      },
      id: "adam-kral",
      width: 390,
    })
    const measure = () =>
      page
        .locator("[data-tree] > div")
        .evaluate((tree: HTMLElement) => [tree.style.width, tree.style.height])
    const size = await measure()
    await addRelative(page, ["Partner i bývalý", "Manželství"], "Berta Králová")
    assert.deepEqual(await measure(), size)
    assertNear((await readTree(page)).anchor.left, 0)
    assert.ok(await isDone(page, /^Vycentrovat/))
  })
})

describe("the way back to the person in the middle", () => {
  it("brings them back in the same scale", async (testContext) => {
    const page = await openTree(testContext)
    assert.ok(await isDone(page, /^Vycentrovat/))
    await findControl(page, "Přiblížit").click()
    await findControl(page, "Přiblížit").click()
    await waitForScale(page, 1.5)
    await drag(page, EMPTY, { left: 100, top: 50 })
    assert.ok(!(await isDone(page, /^Vycentrovat/)))

    await findControl(page, "Vycentrovat osobu Anna Nováková").click()
    await waitForCentre(page)
    await findStatus(page).getByText("Vycentrováno").waitFor()
    const { anchor, scale } = await readTree(page)
    assert.equal(scale, 1.5)
    assertNear(anchor.left, 0)
    assertNear(anchor.top, 0)
  })

  it("has nothing to do once the tree fits", async (testContext) => {
    const page = await openTree(testContext)
    await drag(page, EMPTY, { left: 600, top: 0 })
    assert.equal((await readTree(page)).left, 0)
    assert.ok(!(await isDone(page, /^Vycentrovat/)))
    for (const scale of [0.8, 0.67, 0.5]) {
      await findControl(page, "Oddálit").click()
      await waitForScale(page, scale)
    }
    await waitForCentre(page)
    await page.locator("[data-tree-controls]:not([data-can-move])").waitFor()
  })

  it("keeps them in the middle when the window changes", async (testContext) => {
    const page = await openTree(testContext)
    await page.setViewportSize({ width: 1000, height: 900 })
    await page.waitForTimeout(100)
    assertNear((await readTree(page)).anchor.left, 0)
  })
})

describe("the keys over a tree", () => {
  it("zooms around the person with the focus and goes back by Home", async (testContext) => {
    const page = await openTree(testContext)
    await page.getByRole("link", { name: FATHER }).focus()
    const place = await findMiddle(page, FATHER)
    await page.keyboard.press("+")
    await waitForScale(page, 1.25)
    const larger = await findMiddle(page, FATHER)
    assertNear(larger.left, place.left)
    assertNear(larger.top, place.top)

    await page.keyboard.press("-")
    await waitForScale(page, 1)
    await page.keyboard.press("Control+-")
    await page.keyboard.press("Home")
    await page.waitForSelector("[data-is-anchor]:focus")
    await waitForCentre(page)
    assert.equal((await readTree(page)).scale, 1)
  })

  it("zooms around the middle right after Home", async (testContext) => {
    const page = await openTree(testContext)
    await drag(page, EMPTY, { left: 150, top: 0 })
    await page.getByRole("link", { name: FATHER }).focus()
    await page.keyboard.press("Home")
    await page.keyboard.press("+")
    await waitForScale(page, 1.25)
    assertNear((await readTree(page)).anchor.left, 0)
  })

  it("leaves the keys alone where the focus is elsewhere", async (testContext) => {
    const page = await openTree(testContext)
    await page.getByRole("link", { name: "Upravit osobu" }).focus()
    await page.keyboard.press("+")
    await page.keyboard.press("Home")
    await page.waitForTimeout(100)
    assert.equal((await readTree(page)).scale, 1)
  })

  it("shows the whole of what gets the focus, not under the row", async (testContext) => {
    const page = await openTree(testContext)
    await page.setViewportSize({ width: 1280, height: 420 })
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    const names = await page
      .locator("[data-tree] a")
      .evaluateAll((links) => links.length)
    await findControl(page, /^Vycentrovat/).focus()
    for (let step = 0; step < names; step++) {
      await page.keyboard.press("Tab")
      await page.waitForTimeout(50)
      const isWhole = await page.evaluate(() => {
        const node = document.activeElement!.getBoundingClientRect()
        const canvas = document
          .querySelector("[data-tree]")!
          .getBoundingClientRect()
        const row = document
          .querySelector("[data-tree-controls]")!
          .getBoundingClientRect()
        const seen = [
          node.left - canvas.left,
          canvas.right - node.right,
          node.top - row.bottom,
          innerHeight - node.bottom,
        ]
        return seen.map(Math.round)
      })
      assert.ok(
        isWhole.every((space) => space >= 0),
        `node ${step}: ${isWhole.join(" ")}`
      )
    }
  })
})

describe("a tree for whoever wants less", () => {
  it("does not glide when the system asks for less motion", async (testContext) => {
    const page = await openTree(testContext)
    await page.emulateMedia({ reducedMotion: "reduce" })
    const scale = await findControl(page, "Oddálit").evaluate(
      (button: HTMLElement) => {
        button.click()
        return document
          .querySelector<HTMLElement>("[data-tree]")!
          .style.getPropertyValue("--tree-scale")
      }
    )
    assert.equal(scale, "0.8")
  })

  it("has only the generations over it and its whole size without a script", async (testContext) => {
    const page = await openTree(testContext)
    const { origin } = new URL(page.url())
    const context = await page
      .context()
      .browser()!
      .newContext({ javaScriptEnabled: false })
    testContext.after(() => context.close())
    await context.addCookies([
      { name: "genealogist-tree-scale", value: "0.5", url: origin },
    ])
    const plain = await context.newPage()
    await plain.goto(`${origin}/tree/anna-novakova`)

    assert.equal(
      await plain.locator("[data-tree-controls] button:visible").count(),
      0
    )
    const box = await plain.locator("[data-is-anchor]").boundingBox()
    assert.equal(box!.width, 176)
    // The row is as high as with a script.
    const { y: top } = (await page.locator("[data-tree]").boundingBox())!
    assert.equal((await plain.locator("[data-tree]").boundingBox())!.y, top)
    await plain.getByRole("link", { name: "Předci, nejvýš 1 generace" }).click()
    await plain.waitForURL(/\?ancestors=1$/)
    assert.equal(await plain.getByText("Prarodiče").count(), 0)
  })
})