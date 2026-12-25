import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeApp } from "../../../fake/fake-app.server.ts"

/** The form for a new person on the fake app, with one new event. */
async function openEvent(testContext: TestContext) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const page = await testContext.serve(await createTestServer(app.fetch))
  await page.goto("/persons/add-person", { waitUntil: "networkidle" })
  await page.locator("summary").click()
  await page.getByRole("button", { name: "Přidat událost" }).click()

  const input = page.getByLabel("Datum", { exact: true })
  const group = page
    .getByRole("group", { name: "1. nová událost" })
    .getByRole("group", { name: "Přesnost data" })
  const press = (name: string) => group.getByRole("button", { name }).click()
  /** The pressed buttons, those of one side in brackets. */
  const readPressed = () =>
    group
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.flatMap((button) =>
          button.ariaPressed === "false"
            ? []
            : button.ariaPressed === "mixed"
              ? [`(${button.textContent})`]
              : [button.textContent]
        )
      )
  const readSentence = async () => {
    const id = (await input.getAttribute("aria-describedby"))!.split(" ").at(-1)
    const lines = await page.locator(`[id="${id}"] > div`).allTextContents()
    return lines.join(" | ").replaceAll("\u00A0", " ")
  }
  return { group, input, page, press, readPressed, readSentence }
}

describe("the field of a date", () => {
  it("shows how the typed text is read", async (testContext) => {
    const { input, readPressed, readSentence } = await openEvent(testContext)
    assert.deepEqual(await readPressed(), [])

    await input.fill("9. 1940")
    assert.deepEqual(await readPressed(), ["měsíc a rok"])
    assert.equal(
      await readSentence(),
      "Měsíc a rok: září 1940. Den zůstane nevyplněný."
    )

    await input.fill("9. 1940 – 1948")
    assert.deepEqual(await readPressed(), ["(měsíc a rok)", "(jen rok)"])
    assert.equal(await readSentence(), "Začátek: září 1940 | Konec: rok 1948")

    await input.fill("po vál")
    assert.match(await readSentence(), /^Zatím se to nedá přečíst/)
    await input.blur()
    assert.match(await readSentence(), /^Jako datum se to nedá přečíst/)
    await input.press("End")
    await input.pressSequentially("c")
    assert.match(await readSentence(), /^Jako datum se to nedá přečíst/)
  })

  it("writes the pressed precision and gives the typed day back", async (testContext) => {
    const { group, input, press, readPressed } = await openEvent(testContext)
    await input.fill("12.5.1923")

    await press("jen rok")
    assert.equal(await input.inputValue(), "1923")
    assert.deepEqual(await readPressed(), ["jen rok"])
    await press("okolo roku")
    assert.equal(await input.inputValue(), "okolo 1923")
    await press("celé datum")
    assert.equal(await input.inputValue(), "12. 5. 1923")
    assert.equal(
      await group
        .getByRole("button", { name: "celé datum" })
        .evaluate((button) => button === document.activeElement),
      true
    )
  })

  it("asks for what is missing where it belongs", async (testContext) => {
    const { input, page, press, readPressed, readSentence } =
      await openEvent(testContext)
    await input.fill("1931")

    await press("celé datum")
    assert.equal(await input.inputValue(), "1931")
    assert.deepEqual(await readPressed(), ["jen rok"])
    assert.match(await readSentence(), /^Chybí den a měsíc\./)
    await page.keyboard.type("12. 5. ")
    assert.equal(await input.inputValue(), "12. 5. 1931")
    assert.equal(await readSentence(), "Celé datum: 12. května 1931.")
  })

  it("keeps a refused date until it can be read, then saves it", async (testContext) => {
    const { input, page, press, readSentence } = await openEvent(testContext)
    await page.getByLabel("Jméno").fill("Marie")
    await page.getByLabel("Příjmení", { exact: true }).fill("Zkušební")
    await page.getByLabel("Název").fill("Zkušební sňatek")
    await page.getByLabel("Typ události").fill("sňatek")
    await input.fill("31. 2. 1923")
    const save = page.locator('button[data-variant="primary"]')

    await save.click()
    const error = page.getByText("neexistuje. Oprav ho")
    await error.waitFor()
    assert.equal(await input.inputValue(), "31. 2. 1923")
    assert.equal(await input.getAttribute("aria-invalid"), "true")
    assert.equal(await readSentence(), "")

    await input.fill("2. 19")
    assert.equal(await error.count(), 1)
    await input.fill("2. 1923")
    assert.equal(await error.count(), 0)
    assert.match(await readSentence(), /^Měsíc a rok: únor 1923\./)

    // The same mistake again is said again.
    await input.fill("31. 2. 1923")
    await save.click()
    await error.waitFor()

    // The sentence is silent beside an error, but a button still says what it needs.
    await input.fill("1948–1940")
    await save.click()
    await page.getByText("Konec je před začátkem").waitFor()
    assert.equal(await readSentence(), "")
    await press("celé datum")
    assert.match(await readSentence(), /^U začátku chybí den a měsíc\./)

    await input.fill("2. 1923")
    await save.click()
    await page.getByRole("heading", { level: 1, name: "Osoby" }).waitFor()
    await page.goto("/persons/add-person")
    const option = page
      .getByLabel("Vlastní události")
      .getByRole("option", { name: "Zkušební sňatek" })
    assert.match((await option.textContent())!, /\(2\. 1923\)/)
  })

  it("keeps a refused span refused where one date is wanted", async (testContext) => {
    const { page } = await openEvent(testContext)
    const birth = page.getByLabel("Datum narození")
    const refusal = page.getByText("Rozmezí se tu nedá uložit.")
    await page.reload({ waitUntil: "networkidle" })
    await page.getByLabel("Příjmení", { exact: true }).fill("Zkušební")
    await birth.fill("1940–1948")
    await page.getByRole("button", { name: "Uložit" }).click()
    await page.locator('[aria-invalid="true"]').waitFor()

    await birth.press("End")
    await page.keyboard.type("0")
    await page.keyboard.press("Backspace")
    assert.equal(await birth.inputValue(), "1940–1948")
    assert.equal(await refusal.count(), 1)
  })
})