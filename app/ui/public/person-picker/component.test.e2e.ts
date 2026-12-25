import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../../fake/fake-app.server.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

const LEFTOVER = "Vyber osobu z nabídky, nebo smaž text v poli."

/** The form for a photo on the fake app, with the persons of every form it was sent. */
async function openForm(testContext: TestContext, archive = "novotny") {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const saves: string[][] = []
  const server = await createTestServer(async (request) => {
    const { pathname } = new URL(request.url)
    if (request.method === "POST" && !pathname.startsWith(CONTROLS_PATH)) {
      const form = await request.clone().formData()
      saves.push(form.getAll("personsToConnect").map(String))
    }
    return app.fetch(request)
  })
  const page = await testContext.serve(server)
  if (archive !== "novotny") {
    await page.request.post(`${CONTROLS_PATH}/archive`, { form: { archive } })
  }
  await page.setViewportSize({ width: 1000, height: 900 })
  await page.goto("/photos/add-photo", { waitUntil: "networkidle" })
  return { page, saves }
}

const getField = (page: Page) =>
  page.getByRole("combobox", { name: "Osoby na fotce" })

const getMenu = (page: Page) => page.locator("[popover]:popover-open")

/** The names in the menu, with what tells a person from a namesake. */
const readOptions = (page: Page) =>
  getMenu(page).getByRole("option").allInnerTexts()

const readChosen = (page: Page) =>
  page
    .getByRole("button", { name: /^Odebrat: / })
    .evaluateAll((buttons) =>
      buttons.map((button) => button.ariaLabel!.replace("Odebrat: ", ""))
    )

const readFocused = (page: Page) =>
  page.evaluate(
    () => document.activeElement?.ariaLabel ?? document.activeElement?.role
  )

async function fillIn(page: Page) {
  await page.getByLabel("Název", { exact: true }).fill("Svatba")
  await page.getByLabel("Soubor").setInputFiles({
    name: "svatba.png",
    mimeType: "image/png",
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  })
}

const save = (page: Page) =>
  page.locator('main button[data-variant="primary"]').click()

const JOSEF = "Josef Novotný, narození 1902, úmrtí 1978"
const NAMESAKE = "Josef Novotný, narození 1935, úmrtí 2004"
const ANNA = "Anna Nováková, narození 1934, úmrtí 2019"

describe("the choice of persons", () => {
  it("finds a namesake by the keyboard and sends the one that was marked", async (testContext) => {
    const { page, saves } = await openForm(testContext)
    const field = getField(page)
    await fillIn(page)

    await field.focus()
    assert.equal(await getMenu(page).count(), 0)
    await field.pressSequentially("josef NOVOTNY")
    const options = await readOptions(page)
    assert.equal(options.length, 2)
    assert.match(options[0]!, /1902–1978[^]* · Křesetice · 9 dětí$/)
    assert.match(options[1]!, /1935–2004[^]* · Praha$/)
    await page.getByText("Nalezeny 2 osoby").waitFor()

    await field.press("ArrowDown")
    const marked = await field.getAttribute("aria-activedescendant")
    assert.match(
      await page.locator(`[id="${marked}"]`).innerText(),
      /1935–2004/
    )
    await field.press("Enter")
    assert.deepEqual(await readChosen(page), [NAMESAKE])
    assert.equal(await field.inputValue(), "")
    assert.equal(await getMenu(page).count(), 0)

    // A second Enter has nobody to choose and sends nothing.
    await field.press("Enter")
    assert.equal(await readFocused(page), "combobox")
    assert.equal(saves.length, 0)

    await field.pressSequentially("nováková ann")
    await field.press("Enter")
    assert.deepEqual(await readChosen(page), [ANNA, NAMESAKE])

    await save(page)
    await page.getByRole("heading", { level: 1, name: "Fotky" }).waitFor()
    assert.deepEqual(saves[0]!.toSorted(), ["anna-novakova", "josef-z-prahy"])
  })

  it("chooses by a press, says who is chosen and lets them go", async (testContext) => {
    const { page } = await openForm(testContext)
    const field = getField(page)
    const press = (index: number) =>
      getMenu(page).getByRole("option").nth(index).click()

    await field.click()
    assert.equal(await field.getAttribute("aria-activedescendant"), null)
    await field.fill("josef novotný")
    await press(0)
    assert.equal(await readFocused(page), "combobox")
    await field.fill("josef novotný")
    assert.match((await readOptions(page))[0]!, /vybráno$/)
    // Once more changes nothing.
    await press(0)
    assert.deepEqual(await readChosen(page), [JOSEF])
    await field.fill("josef novotný")
    await press(1)
    await field.fill("anna nováková")
    await press(0)
    assert.deepEqual(await readChosen(page), [ANNA, NAMESAKE, JOSEF])

    await page.keyboard.press("Tab")
    assert.equal(await readFocused(page), `Odebrat: ${ANNA}`)
    await page.keyboard.down("Enter")
    await page.getByText(`Odebráno: ${ANNA}`).waitFor()
    assert.equal(await readFocused(page), `Odebrat: ${NAMESAKE}`)
    // Held, the key repeats.
    await page.keyboard.down("Enter")
    await page.keyboard.up("Enter")
    assert.deepEqual(await readChosen(page), [NAMESAKE, JOSEF])
    await page.keyboard.press("Enter")
    await page.keyboard.press("Enter")
    await page.waitForFunction(
      () => document.activeElement?.role === "combobox"
    )
    assert.deepEqual(await readChosen(page), [])
  })

  it("closes only the menu with Escape and takes the last one back with Backspace", async (testContext) => {
    const { page } = await openForm(testContext)
    const field = getField(page)
    for (const name of ["josef novotný", "anna nováková"]) {
      await field.fill(name)
      await field.press("Enter")
    }

    await field.pressSequentially("no")
    await field.press("Escape")
    assert.equal(await getMenu(page).count(), 0)
    assert.equal(await field.inputValue(), "no")

    await field.press("Backspace")
    await field.press("Backspace")
    assert.deepEqual(await readChosen(page), [ANNA, JOSEF])
    await field.press("Backspace")
    assert.deepEqual(await readChosen(page), [JOSEF])

    // The first press opens the menu, the second marks its first person.
    await field.press("Escape")
    await field.press("ArrowDown")
    assert.equal(await field.getAttribute("aria-activedescendant"), null)
    await field.press("ArrowDown")
    assert.match((await field.getAttribute("aria-activedescendant"))!, /-0$/)
    await field.press("Tab")
    assert.equal(await getMenu(page).count(), 0)
    assert.equal(await readFocused(page), `Odebrat: ${JOSEF}`)
  })

  it("does not save a name nobody was chosen by", async (testContext) => {
    const { page, saves } = await openForm(testContext)
    const field = getField(page)
    await fillIn(page)
    await field.fill("josef")
    await field.press("Tab")
    assert.equal(await field.getAttribute("aria-invalid"), null)

    await save(page)
    await page.getByText(LEFTOVER).waitFor()
    assert.equal(await readFocused(page), "combobox")
    assert.equal(await field.getAttribute("aria-invalid"), "true")
    assert.deepEqual(saves, [])

    await field.fill("")
    await page.getByText(LEFTOVER).waitFor({ state: "detached" })
    await field.press("Escape")
    await save(page)
    await page.getByRole("heading", { level: 1, name: "Fotky" }).waitFor()
    assert.deepEqual(saves, [[]])
  })

  it("keeps the chosen ones in a form that comes back with an error", async (testContext) => {
    const { page, saves } = await openForm(testContext)
    const field = getField(page)
    await fillIn(page)
    await page.getByLabel("Soubor").setInputFiles({
      name: "zapis.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("zápis"),
    })
    await field.fill("josef novotný")
    await field.press("Enter")
    await save(page)
    await page.getByText("Soubor musí být obrázek").waitFor()
    assert.deepEqual(await readChosen(page), [JOSEF])

    await page.getByRole("button", { name: `Odebrat: ${JOSEF}` }).click()
    await field.fill("anna nováková")
    await field.press("Enter")
    await fillIn(page)
    await save(page)
    await page.getByRole("heading", { level: 1, name: "Fotky" }).waitFor()
    assert.deepEqual(saves, [["josef-novotny"], ["anna-novakova"]])
  })

  it("offers the first fifty and says so when nobody is found", async (testContext) => {
    const { page } = await openForm(testContext, "large")
    const field = getField(page)

    await field.click()
    assert.equal((await readOptions(page)).length, 50)
    await page
      .getByText("Prvních 50 z 248 osob. Zkus napsat delší část jména.")
      .waitFor()

    await field.fill("kovářx")
    assert.deepEqual(await readOptions(page), [])
    await getMenu(page)
      .getByText("Pro „kovářx“ se nikdo nenašel", { exact: true })
      .waitFor()
    await field.press("Enter")
    assert.equal(await field.inputValue(), "kovářx")
  })

  it("opens the menu above the field at the foot of the page", async (testContext) => {
    const { page } = await openForm(testContext)
    const field = getField(page)
    const readSide = async () => {
      const menu = (await getMenu(page).boundingBox())!
      const box = (await field.boundingBox())!
      return menu.y > box.y ? "below" : "above"
    }

    await field.click()
    assert.equal(await readSide(), "below")
    await field.press("Escape")
    await page.setViewportSize({ width: 390, height: 640 })
    await field.click()
    assert.equal(await readSide(), "above")
  })

  it("is a list of the browser without a script", async (testContext) => {
    const { page, saves } = await openForm(testContext)
    const context = await page
      .context()
      .browser()!
      .newContext({ javaScriptEnabled: false })
    try {
      const plain = await context.newPage()
      await plain.goto(page.url())
      assert.equal(await plain.getByRole("combobox").count(), 1)
      const list = plain.getByRole("listbox", { name: "Osoby na fotce" })
      const label = await list
        .locator('option[value="josef-z-prahy"]')
        .textContent()
      assert.equal(label, "Josef Novotný (1935–2004, Praha)")

      await fillIn(plain)
      await list.selectOption(["josef-z-prahy", "anna-novakova"])
      await save(plain)
      await plain.getByRole("heading", { level: 1, name: "Fotky" }).waitFor()
      assert.deepEqual(saves[0]!.toSorted(), ["anna-novakova", "josef-z-prahy"])
    } finally {
      await context.close()
    }
  })
})