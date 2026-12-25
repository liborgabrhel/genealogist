import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../fake/fake-app.server.ts"

type Size = { height: number; width: number }

/** The form of a person in a window lower than the form. */
async function openForm(testContext: TestContext, size: Size) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize(size)
  await page.goto("/persons/edit-person/josef-novotny", {
    waitUntil: "networkidle",
  })
  await page.locator("#page-dialog:modal").waitFor()
  return page
}

type Page = Awaited<ReturnType<typeof openForm>>

const readBox = (page: Page) =>
  page.locator("#page-dialog").evaluate((dialog) => {
    const surface = dialog.firstElementChild!.getBoundingClientRect()
    const footer = dialog.querySelector("footer")!.getBoundingClientRect()
    return {
      footerEnd: footer.bottom,
      footerStart: footer.top,
      surfaceEnd: surface.bottom,
      surfaceStart: surface.top,
    }
  })

const scrollToEnd = (page: Page) =>
  page.locator("#page-dialog").evaluate((dialog) => {
    dialog.scrollTop = dialog.scrollHeight
  })

describe("a dialog taller than the window", () => {
  it("scrolls as a whole, from a place beside it too", async (testContext) => {
    const page = await openForm(testContext, { width: 1000, height: 600 })
    const start = await readBox(page)
    assert.equal(start.surfaceStart, 24)
    assert.ok(start.surfaceEnd > 600, `ends at ${start.surfaceEnd}`)

    await page.mouse.move(20, 300)
    await page.mouse.wheel(0, 100)
    await page.waitForFunction(
      () => document.querySelector("#page-dialog")!.scrollTop === 100
    )
    assert.equal((await readBox(page)).surfaceStart, -76)

    await scrollToEnd(page)
    assert.equal(Math.round((await readBox(page)).surfaceEnd), 576)
  })

  it("keeps its footer at the foot of the window", async (testContext) => {
    for (const width of [1000, 390]) {
      const page = await openForm(testContext, { width, height: 600 })
      assert.equal((await readBox(page)).footerEnd, 600)
    }
  })

  it("does not leave a field with the focus under the footer", async (testContext) => {
    const page = await openForm(testContext, { width: 1000, height: 600 })
    for (const name of ["Místo narození", "Národnost", "Vyznání"]) {
      await page.getByLabel(name).focus()
      const field = (await page.getByLabel(name).boundingBox())!
      const { footerStart } = await readBox(page)
      const end = field.y + field.height
      assert.ok(end <= footerStart, `${name} ends at ${end}`)
    }
  })

  it("stays where it is when a button of the footer gets the focus", async (testContext) => {
    const page = await openForm(testContext, { width: 1000, height: 600 })
    const readScroll = () =>
      page.locator("#page-dialog").evaluate((dialog) => dialog.scrollTop)

    await page.getByRole("button", { name: "Uložit" }).focus()
    assert.equal(await readScroll(), 0)
    await page.keyboard.press("Shift+Tab")
    assert.equal(await readScroll(), 0)

    await page.setViewportSize({ width: 1000, height: 400 })
    await page.getByRole("button", { name: "Uložit" }).focus()
    const { footerEnd } = await readBox(page)
    assert.ok(footerEnd <= 420, `ends at ${footerEnd}`)
  })

  it("shows why it was not saved, however far it is scrolled", async (testContext) => {
    const page = await openForm(testContext, { width: 1000, height: 600 })
    await page.request.post(`${CONTROLS_PATH}/trouble`, {
      form: { trouble: "locked" },
    })
    await page.getByLabel("Poznámka").fill("Zkouška")
    await scrollToEnd(page)

    await page.getByRole("button", { name: "Uložit" }).click()
    const retry = page.getByRole("button", { name: "Zkusit znovu" })
    await retry.waitFor()
    await page.waitForFunction(
      () => document.querySelector("#page-dialog")!.scrollTop === 0
    )
    const { y } = (await retry.boundingBox())!
    assert.ok(y > 0 && y < 500, `at ${y}`)
  })

  it("has no footer that stands where there is no room for it", async (testContext) => {
    const page = await openForm(testContext, { width: 800, height: 400 })
    const { footerStart } = await readBox(page)
    assert.ok(footerStart > 400, `starts at ${footerStart}`)
  })
})