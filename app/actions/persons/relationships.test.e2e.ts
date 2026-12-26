import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const VIEW = "?search=novot&sort=birth"
const PERSON = `/persons/anna-novakova${VIEW}`
const OVERVIEW = `/persons/relationships/anna-novakova${VIEW}`

type Page = Awaited<ReturnType<TestContext["serve"]>>

async function openApp(
  testContext: TestContext,
  path: string,
  { hasScript = true } = {}
) {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 800 })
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

const waitForAddress = (page: Page, address: string) =>
  page.waitForURL((url) => url.pathname + url.search === address)

const waitForFocus = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) =>
      document.activeElement?.textContent?.replaceAll(/\s+/g, " ").trim() ===
      expected,
    text
  )

const waitForDialog = (page: Page, title: string) =>
  page.locator(`#page-dialog:modal:has-text("${title}")`).waitFor()

const getLink = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true })

describe("the relationships of a person in a browser", () => {
  it("are reached from the card, changed and left again", async (testContext) => {
    const page = await openApp(testContext, PERSON)
    await page.getByRole("link", { name: /^Upravit vztahy/ }).click()
    await waitForAddress(page, OVERVIEW)

    const edit = "Upravit vztah: Jiří Novák, manžel"
    await getLink(page, edit).click()
    await waitForDialog(page, "Upravit vztah")
    await page.keyboard.press("Escape")
    await waitForAddress(page, OVERVIEW)
    await waitForFocus(page, edit)

    await getLink(page, edit).click()
    await waitForDialog(page, "Upravit vztah")
    await page.getByRole("radio", { name: "Bývalé manželství" }).check()
    await page
      .getByRole("group", { name: "Co se uloží" })
      .getByText("bývalý manžel osoby Anna Nováková")
      .filter({ visible: true })
      .waitFor()
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Zpět do formuláře" }).click()
    await page.getByRole("button", { name: "Uložit" }).click()
    await waitForAddress(page, OVERVIEW)
    await page
      .getByText("Uloženo — Jiří Novák, bývalý manžel osoby Anna Nováková")
      .waitFor()
    // The link says something else by now, and is still the one that was pressed.
    await waitForFocus(page, "Upravit vztah: Jiří Novák, bývalý manžel")

    await getLink(page, "Anna Nováková").click()
    await waitForAddress(page, PERSON)
  })

  it("are deleted and brought back, with a script and without it", async (testContext) => {
    for (const hasScript of [true, false]) {
      const page = await openApp(testContext, OVERVIEW, { hasScript })
      const name = getLink(page, "Jiří Novák")
      const link = getLink(page, "Smazat vztah: Jiří Novák, manžel")
      const question = page.getByRole("dialog", { name: "Smazat vztah?" })

      await link.click()
      await question.waitFor()
      if (hasScript) {
        await waitForDialog(page, "Smazat vztah?")
        await waitForFocus(page, "Smazat vztah?")
        await page.keyboard.press("Escape")
        await waitForFocus(page, "Smazat vztah: Jiří Novák, manžel")
        await link.click()
        await waitForDialog(page, "Smazat vztah?")
      }
      await question.getByRole("button", { name: "Smazat vztah" }).click()
      await page.getByText("Smazáno — vztah: Jiří Novák, manžel").waitFor()
      await waitForAddress(page, OVERVIEW)
      assert.equal(await name.count(), 0)
      // Anna has no other partner, so there is nobody next to go to.
      if (hasScript) await waitForFocus(page, "Vztahy")

      await page.getByRole("button", { name: "Vrátit" }).click()
      await page.getByText("Vráceno — vztah: Jiří Novák, manžel").waitFor()
      await waitForAddress(page, OVERVIEW)
      assert.equal(await name.count(), 1)
      if (hasScript) await waitForFocus(page, "Jiří Novák")
    }
  })

  it("leave the focus to the next one in the group", async (testContext) => {
    const page = await openApp(testContext, OVERVIEW)
    await getLink(page, "Smazat vztah: Josef Novotný, otec").click()
    await waitForDialog(page, "Smazat vztah?")
    await page
      .getByRole("dialog", { name: "Smazat vztah?" })
      .getByRole("button", { name: "Smazat vztah" })
      .click()
    await page.getByText("Smazáno — vztah: Josef Novotný, otec").waitFor()
    await waitForFocus(page, "Marie Novotná")
  })

  it("take a new one and come back to the overview", async (testContext) => {
    const page = await openApp(testContext, OVERVIEW)
    await getLink(page, "Přidat vztah").first().click()
    await waitForDialog(page, "Přidat vztah")
    await page.keyboard.press("Escape")
    await waitForAddress(page, OVERVIEW)
    await waitForFocus(page, "Přidat vztah")
  })

  it("lead from the count on the card to the stepsiblings", async (testContext) => {
    const page = await openApp(testContext, "/persons/zdenek-hajek")
    await page.getByRole("link", { name: /^2 nevlastní sourozenci/ }).click()
    await waitForAddress(page, "/persons/relationships/zdenek-hajek")
    await getLink(page, "Libuše Malá").waitFor()
    assert.equal(new URL(page.url()).hash, "#step-siblings")
  })

  it("tell what to write for a stepsibling once a sibling is chosen", async (testContext) => {
    for (const hasScript of [true, false]) {
      const page = await openApp(
        testContext,
        "/persons/add-relationship/zdenek-hajek",
        { hasScript }
      )
      const advice = page.getByText("Je to nevlastní sourozenec?")
      const content = page.getByText(/nepoužívej volbu „Sourozenec“/)
      assert.equal(await advice.isVisible(), false)
      await page.getByRole("radio", { name: "Sourozenec" }).check()
      await advice.click()
      await content.waitFor()
      await page.getByRole("radio", { name: /^Dítě/ }).check()
      assert.equal(await content.isVisible(), false)
    }
  })

  it("fit a narrow phone, with the dialogs over them", async (testContext) => {
    const page = await openApp(
      testContext,
      "/persons/relationships/zdenek-hajek"
    )
    await page.setViewportSize({ width: 320, height: 600 })
    const readWidth = () =>
      page.evaluate(() =>
        Math.max(
          document.documentElement.scrollWidth,
          document.querySelector("#page-dialog")?.scrollWidth ?? 0
        )
      )
    assert.equal(await readWidth(), 320)
    await page.goto("/persons/relationships/pavel-maly", {
      waitUntil: "networkidle",
    })
    assert.equal(await readWidth(), 320)
    for (const [name, title] of [
      ["Upravit vztah: František Novotný, bratr", "Upravit vztah"],
      ["Smazat vztah: František Novotný, bratr", "Smazat vztah?"],
    ] as const) {
      await getLink(page, name).click()
      await waitForDialog(page, title)
      const advice = page.getByText("Je to nevlastní sourozenec?")
      if (await advice.isVisible()) await advice.click()
      assert.equal(await readWidth(), 320, title)
      await page.keyboard.press("Escape")
      await waitForFocus(page, name)
    }
  })
})