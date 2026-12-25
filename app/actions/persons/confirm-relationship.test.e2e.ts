import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The form of a relationship to Anna Nováková, who has two parents. */
async function openForm(testContext: TestContext) {
  const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.setViewportSize({ width: 1000, height: 900 })
  await page.goto("/persons/add-relationship/anna-novakova", {
    waitUntil: "networkidle",
  })
  return page
}

const getOption = (page: Page, name: string) =>
  page.getByRole("radio", { name })

const getField = (page: Page) =>
  page.getByRole("combobox", { name: "Druhá osoba" })

const save = (page: Page) =>
  page.getByRole("button", { name: "Uložit" }).click()

const getNotice = (page: Page) => page.locator("[data-form-notice]")

/** Chooses a third parent of Anna Nováková, up to the warning, which takes the focus. */
async function warnOfVilem(page: Page) {
  await getOption(page, "Rodič otec").check()
  await getField(page).fill("vilém")
  await getField(page).press("Enter")
  await save(page)
  await page.getByRole("group", { name: "Vztah ještě není uložený." }).waitFor()
  await page.waitForFunction(() =>
    document.activeElement?.matches("[data-form-notice]")
  )
}

type Press = {
  /** How many clicks in a row the browser counts; none for a keyboard. */
  detail: number
  pointerType?: string
  /** When it happens, in milliseconds, so that a slow computer changes nothing. */
  time: number
}

/** Presses a button and says whether the form took it. The click does not say what made it. */
const press = (
  page: Page,
  name: string,
  { detail, pointerType = "", time }: Press
) =>
  page.getByRole("button", { name }).evaluate(
    (button, [count, pointer, timeStamp]) => {
      const init = { bubbles: true, cancelable: true }
      if (pointer !== "") {
        const down = { ...init, pointerType: pointer }
        button.dispatchEvent(new PointerEvent("pointerdown", down))
      }
      const click = new MouseEvent("click", { ...init, detail: count })
      Object.defineProperty(click, "timeStamp", { value: timeStamp })
      return button.dispatchEvent(click)
    },
    [detail, pointerType, time] as const
  )

describe("the warning of a relationship in a browser", () => {
  it("stops at what is unlikely, and saves it once it is confirmed", async (testContext) => {
    const page = await openForm(testContext)
    await warnOfVilem(page)
    await page.getByRole("button", { name: "Uložit i tak" }).click()
    await page
      .getByText("Uloženo — Vilém Kučera, otec osoby Anna Nováková")
      .waitFor()
  })

  it("does not confirm by the second press of a double click", async (testContext) => {
    const page = await openForm(testContext)
    await warnOfVilem(page)
    for (const name of ["Uložit i tak", "Uložit jako nevlastního rodiče"]) {
      assert.equal(await press(page, name, { detail: 2, time: 0 }), false)
    }
    // A keyboard presses without a count, however quickly.
    const key = { detail: 0, time: 0 }
    assert.equal(await press(page, "Uložit i tak", key), true)
    await page
      .getByText("Uloženo — Vilém Kučera, otec osoby Anna Nováková")
      .waitFor()
  })

  it("does not confirm by the second of two quick taps", async (testContext) => {
    const page = await openForm(testContext)
    await getOption(page, "Rodič otec").check()
    await getField(page).fill("vilém")
    await getField(page).press("Enter")
    const tap = (name: string, time: number) =>
      press(page, name, { detail: 1, pointerType: "touch", time })

    // The page with the warning comes between the first tap and the second.
    assert.equal(await tap("Uložit", 10_000), true)
    await getNotice(page).waitFor()
    assert.equal(await tap("Uložit i tak", 10_400), false)
    assert.equal(await tap("Uložit jako nevlastního rodiče", 10_800), false)
    assert.equal(await tap("Uložit i tak", 12_000), true)
    await page
      .getByText("Uloženo — Vilém Kučera, otec osoby Anna Nováková")
      .waitFor()
  })

  it("says only that it saves while a changed choice is on its way", async (testContext) => {
    const page = await openForm(testContext)
    await warnOfVilem(page)
    await getOption(page, "Sourozenec").check()
    await page.route("**/persons/add-relationship/**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      await route.continue()
    })
    await save(page)
    const button = page.locator('button[aria-busy="true"]')
    await button.getByText("Ukládání…").waitFor()
    const label = button.getByText("Uložit", { exact: true })
    assert.equal(await label.isVisible(), false)
    await page.getByText("Uloženo — Vilém Kučera, bratr osoby").waitFor()
  })

  it("asks again about another choice, and not about the one it came back to", async (testContext) => {
    const page = await openForm(testContext)
    await warnOfVilem(page)
    const { height } = (await getNotice(page).boundingBox())!
    const step = page.getByRole("button", {
      name: "Uložit jako nevlastního rodiče",
    })
    const confirm = page.getByRole("button", { name: "Uložit i tak" })
    assert.ok(await step.isVisible())

    await getOption(page, "Dítě syn").check()
    await page.getByText("Varování platí pro předchozí výběr.").waitFor()
    assert.equal(await step.isVisible(), false)
    assert.equal(await confirm.count(), 0)
    assert.equal((await getNotice(page).boundingBox())!.height, height)
    await getOption(page, "Rodič otec").check()
    await confirm.waitFor()

    await getField(page).fill("karel háj")
    await getField(page).press("Enter")
    await save(page)
    await getNotice(page).getByText("Rodiče: Josef Novotný").waitFor()
    await confirm.click()
    await page.getByText("Uloženo — Karel Hájek, otec osoby").waitFor()
    await page.getByRole("link", { name: "Upravit osobu: Karel" }).waitFor()
  })

  it("confirms by Enter, and saves as a step-parent only by its button", async (testContext) => {
    const page = await openForm(testContext)
    await warnOfVilem(page)
    await getOption(page, "Rodič otec").press("Enter")
    await page.getByText("Uloženo — Vilém Kučera, otec osoby").waitFor()

    const other = await openForm(testContext)
    await warnOfVilem(other)
    await other
      .getByRole("button", { name: "Uložit jako nevlastního rodiče" })
      .click()
    await other
      .getByText("Uloženo — Vilém Kučera, nevlastní otec osoby")
      .waitFor()
  })
})