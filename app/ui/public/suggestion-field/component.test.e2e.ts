import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeGenealogist } from "../../../fake/fake-genealogist.server.ts"
import { createLargeArchive } from "../../../fake/large-archive.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

const PATH = "/persons/add-event/person-0-0"

/** The type of an event in the large archive, where one person has _Zaměstání_ and 16 _Zaměstnání_. */
async function openField(
  testContext: TestContext,
  {
    hasScript = true,
    isTouched = false,
    untilScript,
  }: {
    hasScript?: boolean
    isTouched?: boolean
    /** The script of the field comes only after it. */
    untilScript?: Promise<void>
  } = {}
) {
  const app = await createFakeGenealogist(createLargeArchive(), "test")
  testContext.after(() => app.close())
  const saves: string[] = []
  const server = await createTestServer(async (request) => {
    if (request.method === "POST") {
      saves.push(String((await request.clone().formData()).get("type")))
    }
    return app.fetch(request)
  })
  let page = await testContext.serve(server)
  if (!hasScript || isTouched) {
    const context = await page.context().browser()!.newContext({
      baseURL: server.baseUrl,
      hasTouch: isTouched,
      isMobile: isTouched,
      javaScriptEnabled: hasScript,
    })
    testContext.after(() => context.close())
    page = await context.newPage()
  }
  await page.setViewportSize({ width: isTouched ? 390 : 1000, height: 900 })
  if (untilScript !== undefined) {
    await page.route(/suggestion-field\/component/, async (route) => {
      await untilScript
      await route.continue()
    })
  }
  await page.goto(PATH, {
    waitUntil: untilScript === undefined ? "networkidle" : "commit",
  })
  return { page, saves }
}

const getField = (page: Page) =>
  page.getByRole("combobox", { name: "Typ události" })

const getMenu = (page: Page) => page.locator("[popover]:popover-open")

/** The options as a screen reader has them, the marked one between stars. */
const readOptions = async (page: Page) => {
  const options = getMenu(page).getByRole("option")
  const marked = await getField(page).getAttribute("aria-activedescendant")
  return Promise.all(
    (await options.all()).map(async (option) => {
      const name = (await option.ariaSnapshot())
        .replace(/^- option "(.*?)".*$/s, "$1")
        .replaceAll('\\"', '"')
      return (await option.getAttribute("id")) === marked ? `*${name}*` : name
    })
  )
}

/** The sentence under the field, which is its description. */
const readNote = (page: Page) =>
  getField(page).evaluate(
    (field) =>
      document.getElementById(field.getAttribute("aria-describedby")!)!
        .innerText
  )

const readFocused = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("name"))

describe("a field with suggestions", () => {
  it("offers all the values by their use, and takes one by a key", async (testContext) => {
    const { page, saves } = await openField(testContext)
    const field = getField(page)
    assert.equal(await getMenu(page).count(), 0, "the focus opens nothing")

    await page.keyboard.press("ArrowDown")
    const options = await readOptions(page)
    assert.match(options[0]!, /^Narození použito 248krát$/)
    assert.match(options[1]!, /^Úmrtí použito \d+krát$/)
    assert.deepEqual(options.slice(2), [
      "Zaměstnání použito 16krát",
      "Neurčený typ použito jednou",
      "Setkání použito jednou",
      "Slavnostní shromáždění spolku vysloužilců použito jednou",
      "Stěhování použito jednou",
      "Zaměstání použito jednou · možný překlep",
      "Sňatek zatím nepoužito",
      "Rozvod zatím nepoužito",
    ])
    await page.keyboard.press("Enter")
    assert.equal(await field.inputValue(), "")
    assert.equal(await getMenu(page).count(), 0)

    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("Enter")
    assert.equal(await field.inputValue(), "Sňatek")
    await page.keyboard.press("Enter")
    assert.deepEqual(saves, [])

    await page.keyboard.press("ArrowDown")
    assert.equal(
      (await readOptions(page)).at(-2),
      "*Sňatek vybráno zatím nepoužito*"
    )
  })

  it("narrows the menu down by what is typed", async (testContext) => {
    const { page } = await openField(testContext)
    const field = getField(page)
    const status = page
      .locator("#page-dialog [role=status]")
      .filter({ hasText: /shod/ })

    await field.pressSequentially("ti")
    assert.deepEqual(await readOptions(page), [
      (await readOptions(page))[0]!,
      "Ponechat „ti“",
    ])
    assert.match((await readOptions(page))[0]!, /^\*Úmrtí použito/)
    assert.equal(await status.textContent(), "Nalezena 1 shoda")

    await page.keyboard.press("Tab")
    assert.equal(await field.inputValue(), "ti", "Tab chooses nothing")
    assert.equal(await readFocused(page), "name")
    assert.equal(await getMenu(page).count(), 0)
    assert.equal(await readNote(page), "Nový typ se uloží spolu s událostí.")

    await field.fill(" SNATEK ")
    assert.deepEqual(await readOptions(page), [
      "*Sňatek vybráno zatím nepoužito*",
    ])
    await page.keyboard.press("Escape")
    assert.equal(await getMenu(page).count(), 0)
    assert.ok(await page.locator("#page-dialog").isVisible())
    await page.keyboard.press("Tab")
    assert.equal(await field.inputValue(), "Sňatek")
    assert.equal(await readNote(page), "Povinné.")
  })

  it("keeps a new value, and saves it", async (testContext) => {
    const { page, saves } = await openField(testContext)
    const field = getField(page)
    await field.fill("Biřmování")

    assert.match(
      await getMenu(page).innerText(),
      /^Takový typ v archivu není\.\s+Smaž text v poli a uvidíš celou nabídku\./
    )
    assert.deepEqual(await readOptions(page), ["*Ponechat „Biřmování“*"])
    await page.keyboard.press("Enter")
    assert.equal(await field.inputValue(), "Biřmování")
    assert.equal(await readNote(page), "Nový typ se uloží spolu s událostí.")

    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — Biřmování").waitFor()
    assert.deepEqual(saves, ["Biřmování"])
    await getField(page).click()
    assert.ok(
      (await readOptions(page)).includes("*Biřmování vybráno použito jednou*")
    )
  })

  it("warns of a likely typo and never stops it", async (testContext) => {
    const { page, saves } = await openField(testContext)
    const field = getField(page)
    await field.fill("Zamestnni")
    assert.match(
      await getMenu(page).innerText(),
      /^Takový typ v archivu není\.\s+Podobný zápis/
    )
    assert.deepEqual(await readOptions(page), [
      "*Zaměstnání použito 16krát*",
      "Ponechat „Zamestnni“",
    ])
    assert.equal(
      await readNote(page),
      "Možný překlep. Použít „Zaměstnání“",
      "while typing, so that nothing moves later"
    )

    await page.getByRole("button", { name: "Použít „Zaměstnání“" }).click()
    assert.equal(await field.inputValue(), "Zaměstnání")
    assert.equal(await readFocused(page), "type")
    assert.equal(await getMenu(page).count(), 0)
    assert.equal(await readNote(page), "Povinné.")

    // A typo the archive has already.
    await field.fill("zamestani")
    await page.keyboard.press("Tab")
    assert.equal(await field.inputValue(), "Zaměstání")
    assert.match(await readNote(page), /^Možný překlep\./)
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — Zaměstání").waitFor()
    assert.deepEqual(saves, ["Zaměstání"])
  })

  it("takes over what was typed before the script came", async (testContext) => {
    const script = Promise.withResolvers<void>()
    const { page } = await openField(testContext, {
      untilScript: script.promise,
    })
    const field = page.getByLabel("Typ události")
    await field.fill("snatek")
    await page.getByLabel("Název").focus()
    assert.notEqual(await field.getAttribute("list"), null)

    script.resolve()
    await page.locator("input[name=type]:not([list])").waitFor()
    assert.equal(await field.inputValue(), "Sňatek")
    assert.equal(await getMenu(page).count(), 0)
    assert.equal(await readFocused(page), "name")
  })

  it("lets an error go once there is another text", async (testContext) => {
    const { page } = await openField(testContext)
    const field = getField(page)
    await field.fill(" ")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page
      .locator("#page-dialog")
      .getByText("Vyplň typ události.")
      .waitFor()
    assert.equal(await field.getAttribute("aria-invalid"), "true")

    await field.fill("Úmrtí")
    assert.equal(await field.getAttribute("aria-invalid"), null)
    assert.equal(await readNote(page), "Povinné.")
  })

  it("opens and closes by a press, also by touch", async (testContext) => {
    const { page } = await openField(testContext, { isTouched: true })
    const field = getField(page)
    const arrow = page.getByRole("button", { name: "Zobrazit nabídku" })
    await field.tap()
    await getMenu(page).waitFor()
    await arrow.tap()
    await getMenu(page).waitFor({ state: "detached" })
    await arrow.tap()
    const option = getMenu(page).getByRole("option", { name: /^Zaměstnání/ })
    assert.ok((await option.boundingBox())!.height >= 44)
    await option.tap()
    assert.equal(await field.inputValue(), "Zaměstnání")
    assert.equal(await getMenu(page).count(), 0)
  })

  it("is a field with the list of the browser without a script", async (testContext) => {
    const { page, saves } = await openField(testContext, { hasScript: false })
    const field = page.getByLabel("Typ události")
    const list = page.locator(`#${await field.getAttribute("list")} option`)
    assert.equal(await list.count(), 10)
    assert.equal(await page.getByLabel("Zobrazit nabídku").isVisible(), false)
    await field.fill("snatek")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.getByText("Uloženo — Sňatek").waitFor()
    assert.deepEqual(saves, ["snatek"])
    assert.equal(await field.inputValue(), "Sňatek")
  })
})