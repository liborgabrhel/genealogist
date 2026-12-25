import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { type FakeArchive } from "../../fake/fake-archive.ts"
import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const PATH = "/persons/add-relationship/anna-novakova"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The app at a page, the form of a relationship to Anna Nováková unless told otherwise. */
async function openApp(
  testContext: TestContext,
  { archive = NOVOTNY_FAMILY, path = PATH, hasScript = true } = {}
) {
  const app = await createFakeGenealogist(archive as FakeArchive, "test")
  testContext.after(() => app.close())
  const server = await createTestServer(app.fetch)
  const served = await testContext.serve(server)
  let page = served
  if (!hasScript) {
    const context = await served
      .context()
      .browser()!
      .newContext({ baseURL: server.baseUrl, javaScriptEnabled: false })
    testContext.after(() => context.close())
    page = await context.newPage()
  }
  await page.setViewportSize({ width: 1000, height: 900 })
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const getOption = (page: Page, name: string) =>
  page.getByRole("radio", { name })

const getField = (page: Page) =>
  page.getByRole("combobox", { name: "Druhá osoba" })

/** The lines of the preview that are in sight, as they are read. */
const readPreview = async (page: Page) => {
  const lines = await page
    .getByRole("group", { name: "Co se uloží" })
    .getByRole("listitem")
    .allInnerTexts()
  return lines.map((line) => line.replaceAll(/\s+/g, " "))
}

const readRelative = (page: Page) =>
  page
    .locator("#page-dialog form")
    .first()
    .evaluate((form: HTMLFormElement) => new FormData(form).get("relative"))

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

describe("the form of a relationship in a browser", () => {
  it("shows both sides as they will be saved, and leads back to the list", async (testContext) => {
    const page = await openApp(testContext, { path: "/persons" })
    const link = page.getByRole("link", {
      name: "Přidat vztah k osobě Anna Nováková",
    })
    await link.click()
    await page.locator("#page-dialog:modal").waitFor()
    assert.ok(await getOption(page, "Rodič").first().isVisible())
    assert.deepEqual(await readPreview(page), [
      "Nejdřív vyber vztah, potom osobu. Vztah tu uvidíš z obou stran.",
    ])

    await getOption(page, "Partner i bývalý").check()
    await page.getByText("O jaký vztah jde?").waitFor()
    assert.deepEqual(await readPreview(page), ["Vyber, o jaký vztah jde."])
    await getOption(page, "Bývalé manželství").check()
    assert.deepEqual(await readPreview(page), [
      "druhá osoba dříve v manželství s osobou Anna Nováková",
      "Vyber druhou osobu.",
    ])
    await getField(page).fill("vilém")
    await getField(page).press("Enter")
    const preview = await readPreview(page)
    assert.match(
      preview[0]!,
      /^Vilém Kučera .*bývalý manžel osoby Anna Nováková$/
    )
    assert.match(
      preview[1]!,
      /^Anna Nováková .*bývalá manželka osoby Vilém Kučera$/
    )

    await save(page)
    await page
      .getByText("Uloženo — Vilém Kučera, bývalý manžel osoby Anna Nováková")
      .waitFor()
    // The page is drawn before its address is written.
    await page.waitForURL("**/persons")
    await page.waitForFunction(() =>
      document.activeElement?.textContent?.startsWith("Přidat vztah")
    )
  })

  it("lets go of whom another role leaves out, and gives them back", async (testContext) => {
    const page = await openApp(testContext)
    await getOption(page, "Nevlastní rodič").check()
    await getField(page).fill("josef novotný")
    await getField(page).press("Enter")
    assert.equal(await readRelative(page), "josef-novotny")

    // The parent they are already.
    await getOption(page, "Rodič otec").check()
    const released = page.locator("p:has(strong:has-text('Odebráno: Josef'))")
    await released.waitFor()
    assert.match(
      await released.innerText(),
      /Nabídka vynechává už zapsané rodiče a všechny potomky\.$/
    )
    assert.equal(await readRelative(page), "")
    assert.equal((await readPreview(page))[1], "Vyber druhou osobu.")

    await getOption(page, "Nevlastní rodič").check()
    await released.waitFor({ state: "detached" })
    await page.getByRole("button", { name: /^Odebrat: Josef/ }).waitFor()
    assert.equal(await readRelative(page), "josef-novotny")
  })

  it("says why somebody is not among those it offers", async (testContext) => {
    const page = await openApp(testContext)
    const menu = page.locator("[popover]:popover-open")
    await getOption(page, "Rodič otec").check()

    await getField(page).fill("josef")
    await menu.getByRole("option").first().waitFor()
    await menu.getByText("Nabídka vynechává už zapsané rodiče").waitFor()
    await getField(page).fill("eva nov")
    await menu.getByText("Pro „eva nov“ se nikdo nenašel").waitFor()
    await menu.getByText("Nabídka vynechává už zapsané rodiče").waitFor()
    await getField(page).fill("anna nov")
    await menu
      .getByText(
        "Osoba Anna Nováková v nabídce není, protože k ní přidáváš vztah."
      )
      .waitFor()
  })

  it("asks for what is missing in the order of the form", async (testContext) => {
    const page = await openApp(testContext)
    const waitForFocus = (selector: string) =>
      page.waitForFunction(
        (expected) => document.activeElement?.matches(expected),
        selector
      )

    await save(page)
    await waitForFocus('[name="role"][value="parent"]')
    await getOption(page, "Partner i bývalý").check()
    await save(page)
    await waitForFocus('[name="partnership"][value="spouse"]')
    // The kind is asked for only of a partner.
    await getOption(page, "Nevlastní rodič").check()
    await save(page)
    await waitForFocus('[role="combobox"]')
    await page.locator('[role="combobox"][aria-invalid="true"]').waitFor()
    await getField(page).fill("vilém")
    await getField(page).press("Enter")
    await save(page)
    await page
      .getByText("Uloženo — Vilém Kučera, nevlastní otec osoby")
      .waitFor()
  })

  it("stops at what is unlikely, and saves it once it is confirmed", async (testContext) => {
    const page = await openApp(testContext)
    await warnOfVilem(page)
    await page.getByRole("button", { name: "Uložit i tak" }).click()
    await page
      .getByText("Uloženo — Vilém Kučera, otec osoby Anna Nováková")
      .waitFor()
  })

  it("does not confirm by the second press of a double click or a double tap", async (testContext) => {
    const page = await openApp(testContext)
    await warnOfVilem(page)
    /** Whether the button took each press; the form is not sent by any of them. */
    const press = (name: string, details: number[], pointerType: string) =>
      page.getByRole("button", { name }).evaluate(
        (button, [clicks, pointer]) => {
          const stop = (event: Event) => {
            event.preventDefault()
          }
          document.addEventListener("submit", stop, { capture: true })
          const taken = clicks.map((detail) =>
            button.dispatchEvent(
              new PointerEvent("click", {
                bubbles: true,
                cancelable: true,
                detail,
                pointerType: pointer,
              })
            )
          )
          document.removeEventListener("submit", stop, { capture: true })
          return taken
        },
        [details, pointerType] as const
      )

    for (const name of ["Uložit i tak", "Uložit jako nevlastního rodiče"]) {
      assert.deepEqual(await press(name, [1, 2], "mouse"), [true, false])
      await page.waitForTimeout(600)
      assert.deepEqual(await press(name, [1, 1], "touch"), [true, false])
      // A keyboard and a screen reader press without a count.
      assert.deepEqual(await press(name, [0, 0], ""), [true, true])
    }
  })

  it("says only that it saves while a changed choice is on its way", async (testContext) => {
    const page = await openApp(testContext)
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
    const page = await openApp(testContext)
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
    const page = await openApp(testContext)
    await warnOfVilem(page)
    await getOption(page, "Rodič otec").press("Enter")
    await page.getByText("Uloženo — Vilém Kučera, otec osoby").waitFor()

    const other = await openApp(testContext)
    await warnOfVilem(other)
    await other
      .getByRole("button", { name: "Uložit jako nevlastního rodiče" })
      .click()
    await other
      .getByText("Uloženo — Vilém Kučera, nevlastní otec osoby")
      .waitFor()
  })

  it("keeps what was chosen when the database refuses it, and is sent again", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
    testContext.after(() => app.close())
    const page = await testContext.serve(await createTestServer(app.fetch))
    await page.goto(PATH, { waitUntil: "networkidle" })
    await getOption(page, "Partner i bývalý").check()
    await getOption(page, "Bývalý partnerský vztah").check()
    await getField(page).fill("vilém")
    await getField(page).press("Enter")
    const preview = await readPreview(page)

    app.trouble("locked")
    await save(page)
    const retry = page.getByRole("button", { name: "Zkusit znovu" })
    await retry.waitFor()
    assert.deepEqual(await readPreview(page), preview)
    app.trouble(undefined)
    await retry.click()
    await page.getByText("Uloženo — Vilém Kučera, bývalý partner").waitFor()
  })

  it("says when a role leaves nobody, and stops at the role", async (testContext) => {
    const page = await openApp(testContext, {
      archive: MARRIED_PAIR,
      path: "/persons/add-relationship/adam-kral",
    })
    await getOption(page, "Partner i bývalý").check()
    await getOption(page, "Manželství i po").check()
    await page.getByText("Pro volbu „Partner“ není koho vybrat").waitFor()
    assert.equal(await getField(page).isVisible(), false)
    assert.deepEqual(await readPreview(page), [
      "Změň volbu „Partner“ a pak vyber druhou osobu.",
    ])

    await save(page)
    await page.waitForFunction(
      () => (document.activeElement as HTMLInputElement).value === "partner"
    )
    assert.match(page.url(), /\/add-relationship\/adam-kral$/)
    await getOption(page, "Rodič otec").check()
    assert.ok(await getField(page).isVisible())
  })

  it("stops at the role when a refused save has left nobody for it", async (testContext) => {
    const page = await openApp(testContext, {
      archive: { ...MARRIED_PAIR, relationships: [] },
      path: "/persons/add-relationship/adam-kral",
    })
    await getOption(page, "Nevlastní rodič").check()
    await getField(page).fill("berta")
    await getField(page).press("Enter")
    await page.request.post(page.url(), {
      form: { role: "step-parent", relative: "berta-kralova" },
      headers: { Origin: new URL(page.url()).origin },
    })

    await save(page)
    await page.getByText("Vztah se neuložil").waitFor()
    await page.waitForFunction(
      () => (document.activeElement as HTMLInputElement).value === "step-parent"
    )
  })

  it("works without a script, and refuses who does not fit", async (testContext) => {
    const page = await openApp(testContext, { hasScript: false })
    const select = page.locator('select[name="relative"]')
    assert.deepEqual(await readPreview(page), [
      "Nejdřív vyber vztah, potom osobu.",
    ])
    await getOption(page, "Rodič otec").check()
    assert.deepEqual(await readPreview(page), [
      "druhá osoba rodič osoby Anna Nováková",
    ])

    await select.selectOption("josef-novotny")
    await save(page)
    await page
      .getByText("v archivu už je: Josef Novotný, otec osoby Anna Nováková.")
      .waitFor()
    assert.ok(await getOption(page, "Rodič otec").isChecked())
    assert.equal(await select.inputValue(), "")
    await select.selectOption("vilem-kucera")
    await save(page)
    await page.getByText("Dítě už má zapsané dva rodiče").waitFor()
    await select.selectOption("karel-hajek")
    await page.getByText("Varování platí pro předchozí výběr.").waitFor()
    await select.selectOption("vilem-kucera")
    await page.getByRole("button", { name: "Uložit i tak" }).click()
    await page
      .getByText("Uloženo — Vilém Kučera, otec osoby Anna Nováková")
      .waitFor()
  })

  it("lets go of somebody who stopped fitting while it was open", async (testContext) => {
    const page = await openApp(testContext)
    const form = { role: "step-parent", relative: "vilem-kucera" }
    await getOption(page, "Nevlastní rodič").check()
    await getField(page).fill("vilém")
    await getField(page).press("Enter")
    // The same relationship from another window.
    const headers = { Origin: new URL(page.url()).origin }
    await page.request.post(PATH, { form, headers })

    await save(page)
    await page
      .getByText("v archivu už je: Vilém Kučera, nevlastní otec osoby")
      .waitFor()
    await page.getByText("Odebráno: Vilém Kučera").first().waitFor()
    assert.equal(await readRelative(page), "")
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("role") === "combobox"
    )
  })

  it("asks before it is closed with something chosen", async (testContext) => {
    const page = await openApp(testContext)
    await getOption(page, "Rodič otec").check()
    await page.keyboard.press("Escape")
    await page.getByText("Vztah k osobě Anna Nováková se neuloží.").waitFor()
  })

  it("closes at once when there is nobody else in the archive any more", async (testContext) => {
    const page = await openApp(testContext, {
      archive: { ...MARRIED_PAIR, relationships: [] },
      path: "/persons/add-relationship/adam-kral",
    })
    await getOption(page, "Rodič otec").check()
    await getField(page).fill("berta")
    await getField(page).press("Enter")
    await page.request.post("/persons/delete-person/berta-kralova", {
      headers: { Origin: new URL(page.url()).origin },
    })
    await save(page)
    await page.getByText("Vybraná osoba už v archivu není").waitFor()
    await page.getByText("V archivu není nikdo další").waitFor()
    await page.keyboard.press("Escape")
    await page.locator("#page-dialog").waitFor({ state: "detached" })

    // Opened again, it has had no form at all.
    await page.goto("/persons/add-relationship/adam-kral")
    await page.locator("#page-dialog:modal").waitFor()
    await page.keyboard.press("Escape")
    await page.locator("#page-dialog").waitFor({ state: "detached" })
  })
})