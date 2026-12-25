import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { Document } from "../../../actions/document.tsx"
import { createAssets } from "../../../assets.ts"
import { migrateDatabase, openDatabase } from "../../../data/database.server.ts"
import { findPersonChoices } from "../../../data/person-choices.server.ts"
import { NOVOTNY_FAMILY } from "../../../fake/novotny-family.ts"
import { writeArchive } from "../../../fake/write-archive.server.ts"
import { createAppRouter } from "../../../router.ts"
import { PersonPicker } from "./component.tsx"

/** A page with the choice of one person, which offers only those the address names, or everybody. */
async function openPicker(testContext: TestContext) {
  const { close, database } = openDatabase(":memory:")
  const assets = createAssets("test")
  const answers: Promise<Response>[] = []
  testContext.after(async () => {
    // A page may still be on its way when the test has seen what it wanted.
    await Promise.allSettled(answers)
    await assets.close()
    await close()
  })
  await migrateDatabase(database)
  await writeArchive(database, NOVOTNY_FAMILY)
  const everybody = await findPersonChoices(database)

  const router = createAppRouter({
    assets,
    database,
    databaseName: "test",
    isDevelopment: false,
    isLogging: false,
  })
  router.get("/pick", ({ render, url }) => {
    const offered = url.searchParams.getAll("offer")
    const persons = everybody.filter(
      ({ id }) => offered.length === 0 || offered.includes(id)
    )
    return render(
      <Document title="Pick">
        <form action="/pick">
          <PersonPicker
            isRequired
            isSingle
            label="Osoba"
            name="person"
            persons={persons}
          />
          <button type="submit">Send</button>
        </form>
        <a href="/pick?offer=anna-novakova&offer=petr-novak">Others</a>
      </Document>
    )
  })
  const page = await testContext.serve(
    await createTestServer((request) => {
      const answer = router.fetch(request)
      answers.push(answer)
      return answer
    })
  )
  await page.goto("/pick", { waitUntil: "networkidle" })
  const field = page.getByRole("combobox", { name: "Osoba" })
  const chosen = page.getByRole("button", { name: /^Odebrat: / })
  const readSent = () =>
    page
      .locator('form[action="/pick"]')
      .evaluate((form: HTMLFormElement) => new FormData(form).get("person"))
  return { chosen, field, page, readSent }
}

describe("the choice of one person", () => {
  it("has no menu while nobody is offered and nothing is typed", async (testContext) => {
    const { field, page } = await openPicker(testContext)
    await page.goto("/pick?offer=nobody", { waitUntil: "networkidle" })
    const menu = page.locator("[popover]:popover-open")

    await field.click()
    assert.equal(await menu.count(), 0)
    await field.fill("a")
    await menu.getByText("Pro „a“ se nikdo nenašel").waitFor()
    await field.fill("")
    await menu.waitFor({ state: "detached" })
  })

  it("replaces the one before", async (testContext) => {
    const { chosen, field, readSent } = await openPicker(testContext)
    for (const name of ["josef novotný", "anna nováková"]) {
      await field.fill(name)
      await field.press("Enter")
    }

    assert.equal(await chosen.count(), 1)
    assert.equal(await readSent(), "anna-novakova")
    assert.equal(await field.getAttribute("placeholder"), "Vybrat jinou osobu")
    await chosen.click()
    assert.equal(await readSent(), "")
  })

  it("says to the form each time it is another", async (testContext) => {
    const { chosen, field, page } = await openPicker(testContext)
    await page.locator('form[action="/pick"]').evaluate((form) => {
      form.addEventListener("change", ({ target }) => {
        if (!(target instanceof HTMLSelectElement)) return
        form.dataset["heard"] = `${form.dataset["heard"] ?? ""}${target.value};`
      })
    })
    const waitForHeard = (heard: string) =>
      page.locator(`form[data-heard="${heard}"]`).waitFor()

    // Choosing the same person again changes nothing.
    for (const name of ["anna nováková", "anna nováková", "petr novák"]) {
      await field.fill(name)
      await field.press("Enter")
    }
    await waitForHeard("anna-novakova;petr-novak;")
    await chosen.click()
    await waitForHeard("anna-novakova;petr-novak;;")
  })

  it("asks for somebody where one is needed", async (testContext) => {
    const { chosen, field, page } = await openPicker(testContext)
    const send = () => page.getByRole("button", { name: "Send" }).click()

    await send()
    await page.getByText("Vyber osobu.").waitFor()
    assert.equal(new URL(page.url()).search, "")
    await field.fill("anna nováková")
    await page.getByText("Vyber osobu.").waitFor()
    await field.press("Enter")
    await page.getByText("Vyber osobu.").waitFor({ state: "detached" })
    assert.equal(await chosen.count(), 1)
    await send()
    await page.waitForURL("**/pick?person=anna-novakova")
  })

  it("lets go of somebody who is no longer offered", async (testContext) => {
    const { chosen, field, page, readSent } = await openPicker(testContext)
    const showOthers = async () => {
      await page.getByRole("link", { name: "Others" }).click()
      await page.waitForURL("**/pick?offer=**")
    }
    await field.fill("josef novotný")
    await field.press("Enter")
    await showOthers()

    await chosen.waitFor({ state: "detached" })
    await page.getByText("Odebráno: Josef Novotný, ").waitFor()
    assert.equal(await readSent(), "")
    await field.click()
    const options = page.locator("[popover]:popover-open [role=option]")
    assert.equal(await options.count(), 2)
  })
})