import { setTimeout as wait } from "node:timers/promises"

import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeApp } from "../../fake/fake-app.server.ts"

const SLOW_ANSWER = 1500
const PERSON = "/persons/anna-novakova"
const PATH = "/persons/add-event/anna-novakova"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/**
 * The fake app at the form of an event of Anna Nováková, unless told otherwise. `delay` holds an answer
 * back once the request is handled.
 */
async function openApp(
  testContext: TestContext,
  {
    delay,
    hasScript = true,
    isTouched = false,
    path = PATH,
  }: {
    delay?: (request: Request) => Promise<void>
    hasScript?: boolean
    isTouched?: boolean
    path?: string
  } = {}
) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const server = await createTestServer(async (request) => {
    const answer = await app.fetch(request)
    await delay?.(request)
    return answer
  })
  const served = await testContext.serve(server)
  let page = served
  if (!hasScript || isTouched) {
    const context = await served.context().browser()!.newContext({
      baseURL: server.baseUrl,
      hasTouch: isTouched,
      isMobile: isTouched,
      javaScriptEnabled: hasScript,
    })
    testContext.after(() => context.close())
    page = await context.newPage()
  }
  await page.setViewportSize({ width: isTouched ? 390 : 1000, height: 900 })
  await page.goto(path, { waitUntil: "networkidle" })
  return page
}

const getOwners = (page: Page) =>
  page.getByRole("combobox", { name: "Čí je to událost" })

const getRelated = (page: Page) =>
  page.getByRole("combobox", { name: "S kým jen souvisí" })

const getInput = (page: Page, name: string) =>
  page.locator(`#page-dialog input[name="${name}"]`)

/** What the form would send. */
const readForm = (page: Page) =>
  page
    .locator("#page-dialog form")
    .first()
    .evaluate((form: HTMLFormElement) => {
      const data = new FormData(form)
      return {
        date: data.get("date"),
        name: data.get("name"),
        note: data.get("note"),
        owners: data.getAll("owners").sort(),
        place: data.get("place"),
        related: data.getAll("related").sort(),
        type: data.get("type"),
      }
    })

const save = (page: Page) =>
  page.getByRole("button", { name: "Uložit" }).click()

const waitForFocus = (page: Page, name: string) =>
  page.waitForFunction(
    (expected) => document.activeElement?.getAttribute("name") === expected,
    name
  )

async function choose(
  page: Page,
  field: ReturnType<typeof getOwners>,
  name: string
) {
  await field.fill(name)
  await page.keyboard.press("Enter")
}

describe("the form of an event in a browser", () => {
  it("copies a register one entry after another", async (testContext) => {
    const page = await openApp(testContext, { path: PERSON })
    const link = page.getByRole("link", {
      name: "Přidat událost k osobě Anna Nováková",
    })
    await link.click()
    await page.locator("#page-dialog:modal").waitFor()
    await waitForFocus(page, "type")

    await getInput(page, "type").fill("krest")
    await getInput(page, "name").fill("Křest dvojčat")
    await getInput(page, "date").fill("1960")
    await getInput(page, "place").fill("Zkušební Lhota")
    await choose(page, getRelated(page), "Božena Novotná")
    await page.getByRole("textbox", { name: "Poznámka" }).fill("Podle matriky")
    await save(page)

    await page.getByText("Uloženo — Křest dvojčat").waitFor()
    await waitForFocus(page, "date")
    const kept = await readForm(page)
    assert.deepEqual(kept, {
      date: "",
      name: "",
      note: "",
      owners: ["anna-novakova"],
      place: "Zkušební Lhota",
      related: [],
      type: kept.type,
    })

    // The next one needs only its date, and another with the same values is saved too.
    for (const date of ["1961", "1961"]) {
      const address = page.url()
      await getInput(page, "date").fill(date)
      await save(page)
      await page.waitForURL((url) => url.href !== address)
      await waitForFocus(page, "date")
      assert.equal((await readForm(page)).date, "")
    }

    // What stays is nothing to lose, and Back is the page of the person.
    await page.keyboard.press("Escape")
    await page.locator("#page-dialog").waitFor({ state: "detached" })
    await page.waitForFunction(() =>
      document.activeElement?.textContent?.startsWith("Přidat událost")
    )
    assert.equal(new URL(page.url()).pathname, PERSON)
    assert.equal(
      await page.getByText("Křest dvojčat", { exact: true }).count(),
      1
    )
    assert.equal(await page.getByText("1961", { exact: true }).count(), 2)
  })

  it("moves somebody from one field to the other", async (testContext) => {
    const page = await openApp(testContext)
    await getRelated(page).fill("Anna Nováková")
    const option = page.getByRole("option", { name: /Anna Nováková/ })
    assert.match((await option.textContent()) ?? "", /v druhém poli$/)

    await page.keyboard.press("Enter")
    await page
      .getByText("Osoba Anna Nováková se přesunula z pole „Čí je to událost“.")
      .waitFor({ state: "attached" })
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLSelectElement>('select[name="owners"]')!
          .selectedOptions.length === 0
    )
    const moved = await readForm(page)
    assert.deepEqual([moved.owners, moved.related], [[], ["anna-novakova"]])
    assert.ok(
      await getRelated(page).evaluate((node) => node === document.activeElement)
    )

    await choose(page, getOwners(page), "Anna Nováková")
    await page
      .getByText("Osoba Anna Nováková se přesunula z pole „S kým jen souvisí“.")
      .waitFor({ state: "attached" })
    const back = await readForm(page)
    assert.deepEqual([back.owners, back.related], [["anna-novakova"], []])
  })

  it("comes back with what is wrong and with all that was written", async (testContext) => {
    const page = await openApp(testContext)
    await page.getByRole("button", { name: /^Odebrat.*Anna Nováková/ }).click()
    await getInput(page, "type").fill("Křest")
    await getInput(page, "place").fill("Zkušební Lhota")
    await save(page)

    const error = page.getByText("Vyber aspoň jednu osobu v kterémkoli")
    await error.waitFor()
    assert.ok(
      await getOwners(page).evaluate((node) => node === document.activeElement)
    )
    assert.equal((await readForm(page)).place, "Zkušební Lhota")

    // Somebody in either field answers it, for good.
    await choose(page, getRelated(page), "Božena Novotná")
    await error.waitFor({ state: "detached" })
    await choose(page, getOwners(page), "Josef Novotný")
    await page.getByRole("button", { name: /^Odebrat.*Josef/ }).waitFor()
    assert.equal(await error.count(), 0)
    await save(page)
    await page.getByText("Uloženo — Křest").waitFor()
    await page.getByText("Vyplněné zůstaly typ a místo.").waitFor()

    // An error takes the place of what was said of the save.
    await getInput(page, "date").fill("po válce")
    await save(page)
    await waitForFocus(page, "date")
    assert.equal(await page.locator("[data-saved-strip]").count(), 0)
    assert.equal(
      await page
        .locator("#page-dialog footer a")
        .evaluate((node) => node.textContent),
      "Zavřít"
    )
  })

  it("asks before a new entry is lost, not before a saved one", async (testContext) => {
    const page = await openApp(testContext)
    await getInput(page, "type").fill("Křest")
    await save(page)
    await waitForFocus(page, "date")
    await page.keyboard.type("1950")
    await page.getByRole("link", { name: "Zavřít", exact: true }).click()
    await page.getByText("Rozepsaná událost se neuloží.").waitFor()
    await page.getByRole("button", { name: "Zahodit změny" }).click()
    await page.locator("#page-dialog").waitFor({ state: "detached" })
  })

  it("leads from a wedding to the marriage, which nobody has to fill in", async (testContext) => {
    const page = await openApp(testContext, {
      path: "/persons/add-event/eva-novakova",
    })
    await getInput(page, "type").fill("Sňatek")
    await choose(page, getOwners(page), "Karel Hájek")
    await save(page)
    await waitForFocus(page, "date")

    // What is written for the next event is asked about, and does not go over to the other form.
    const note = page.getByRole("textbox", { name: "Poznámka" })
    await note.fill("Podle matriky")
    await page.getByRole("link", { name: /^Přidat manželství/ }).click()
    await page.getByRole("button", { name: "Zahodit změny" }).click()
    await waitForFocus(page, "role")
    // The browser loads this form as a whole page, and Escape closes it once the script runs.
    await page.locator("#page-dialog:modal").waitFor()
    const form = await page
      .locator("#page-dialog form")
      .first()
      .evaluate((node: HTMLFormElement) => {
        const data = new FormData(node)
        return ["role", "partnership", "relative", "note"].map((name) =>
          data.get(name)
        )
      })
    assert.deepEqual(form, ["partner", "spouse", "karel-hajek", ""])

    // Nobody has changed anything, so nothing is asked, and nothing has been saved.
    await page.keyboard.press("Escape")
    await page.locator("#page-dialog").waitFor({ state: "detached" })
    assert.equal(new URL(page.url()).pathname, "/persons/eva-novakova")
    await page.waitForFunction(() =>
      document.activeElement?.textContent?.startsWith("Přidat vztah")
    )
    await page.goto("/persons/relationships/eva-novakova")
    assert.equal(
      await page.getByRole("link", { name: /^Upravit vztah: Karel/ }).count(),
      0
    )
  })

  it("leads from a marriage without a wedding to the wedding", async (testContext) => {
    const page = await openApp(testContext, {
      path: "/persons/add-relationship/eva-novakova?role=partner&partnership=spouse&with=karel-hajek",
    })
    await save(page)
    await page.getByRole("link", { name: /^Přidat sňatek/ }).click()
    await page.locator("#page-dialog:modal").waitFor()
    await waitForFocus(page, "date")
    const { owners, type } = await readForm(page)
    assert.deepEqual(
      [type, ...owners],
      ["Sňatek", "eva-novakova", "karel-hajek"]
    )

    await page.keyboard.press("Escape")
    await page.locator("#page-dialog").waitFor({ state: "detached" })
    await page.waitForFunction(() =>
      document.activeElement?.textContent?.startsWith("Přidat událost")
    )

    // The two are married already, so their wedding has nothing to offer.
    await page.goBack()
    await waitForFocus(page, "date")
    await save(page)
    await page.getByText(/^Uloženo — Sňatek/).waitFor()
    assert.equal(
      await page.getByRole("link", { name: /^Přidat manželství/ }).count(),
      0
    )
    assert.deepEqual((await readForm(page)).owners, ["eva-novakova"])
  })

  it("is emptied when the theme changes once it is saved, before the next form comes", async (testContext) => {
    let isLate = true
    const isNextForm = (url: string) => new URL(url).searchParams.has("after")
    const page = await openApp(testContext, {
      delay: async ({ url }) => {
        if (!isLate || !isNextForm(url)) return
        isLate = false
        await wait(SLOW_ANSWER)
      },
    })
    await getInput(page, "type").fill("Křest")
    await getInput(page, "place").fill("Zkušební Lhota")
    await getInput(page, "date").fill("1950")
    const nextForm = page.waitForRequest((request) => isNextForm(request.url()))
    await save(page)
    await nextForm
    // The switch lies under the dialog, so its form is sent as its button would send it.
    await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>(
        'button[name="theme"][value="dark"]'
      )!
      button.form!.requestSubmit(button)
    })
    await page
      .locator('button[value="dark"][aria-pressed="true"]')
      .waitFor({ state: "attached" })

    await page.waitForURL(/[?]after=/)
    await page.getByText("Uloženo — Křest: Anna Nováková").waitFor()
    const { date, place } = await readForm(page)
    assert.deepEqual([date, place], ["", "Zkušební Lhota"])
    await page.goto(PERSON, { waitUntil: "networkidle" })
    assert.equal(await page.getByText("Zkušební Lhota").count(), 1)
  })

  it("starts a new entry at the title when it is touched", async (testContext) => {
    const page = await openApp(testContext, { isTouched: true })
    await getInput(page, "type").fill("Křest")
    await save(page)
    await page.getByText("Uloženo — Křest: Anna Nováková").waitFor()
    await page.waitForFunction(
      () => document.activeElement?.textContent === "Přidat událost"
    )
    const { scrollWidth, width } = await page.evaluate(() => ({
      scrollWidth: document.querySelector("#page-dialog")!.scrollWidth,
      width: innerWidth,
    }))
    assert.equal(scrollWidth, width)
  })

  it("works without a script, and refuses somebody in both fields", async (testContext) => {
    const page = await openApp(testContext, { hasScript: false })
    await getInput(page, "type").fill("Křest")
    await page.locator('select[name="related"]').selectOption("anna-novakova")
    await save(page)
    await page
      .getByText("Osoba Anna Nováková je v obou polích. Nech ji jen v jednom.")
      .waitFor()

    await page.locator('select[name="owners"]').selectOption([])
    await save(page)
    await page.getByText("Uloženo — Křest").waitFor()
    const kept = await readForm(page)
    assert.deepEqual([kept.owners, kept.related], [[], ["anna-novakova"]])
  })
})