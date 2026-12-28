import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../fake/novotny-family.ts"
import { refuseSave } from "./refuse-save.ts"

const ORIGIN = "http://localhost"

describe("a save the database refuses", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
    app.trouble("locked")
  })

  afterEach(() => app.close())

  async function save(path: string, body: FormData | URLSearchParams) {
    const headers = { Accept: "text/html", Origin: ORIGIN }
    const response = await app.fetch(
      new Request(new URL(path, ORIGIN), { body, headers, method: "POST" })
    )
    return { page: await response.text(), status: response.status }
  }

  it("returns the form of a person with all that was typed", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const { page, status } = await save(
      "/persons/add-person",
      new URLSearchParams({
        firstName: "Marie",
        lastName: "Zkušební",
        note: "Dlouhá poznámka",
        "birth.place": "Kolín",
      })
    )

    assert.equal(status, 503)
    assert.match(
      page,
      /Uložit se nepovedlo, databázi používá jiný program\.<.*?<button type="submit">Zkusit znovu/s
    )
    for (const typed of ["Marie", "Zkušební", "Dlouhá poznámka", "Kolín"]) {
      assert.ok(page.includes(typed), typed)
    }
  })

  it("returns the form of an event with all that was typed", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const { page, status } = await save(
      "/persons/add-event/anna-novakova",
      new URLSearchParams({
        note: "Dlouhá poznámka",
        place: "Zkušební Lhota",
        related: "anna-novakova",
        type: "Křest",
      })
    )

    assert.equal(status, 503)
    assert.match(page, /databázi používá jiný program/)
    for (const typed of ["Křest", "Zkušební Lhota", "Dlouhá poznámka"]) {
      assert.ok(page.includes(typed), typed)
    }
  })

  it("returns the form of a photo with all but its file", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const form = new FormData()
    form.set("name", "Zkušební snímek")
    form.set("note", "Dlouhá poznámka")
    form.set("file", new File(["a"], "a.png", { type: "image/png" }))
    form.set("personsToConnect", "anna-novakova")
    const { page, status } = await save("/photos/add-photo", form)

    assert.equal(status, 503)
    assert.match(page, /databázi používá jiný program/)
    assert.match(page, /value="Zkušební snímek"/)
    assert.match(page, /Dlouhá poznámka/)
    assert.match(
      page,
      /<option[^>]*(selected[^>]*anna-novakova|anna-novakova[^>]*selected)/
    )
  })

  it("says the code when nobody else holds the database", async (testContext) => {
    testContext.mock.method(console, "error", () => {})
    const refusal = await refuseSave(async () => {
      throw Object.assign(new Error("database or disk is full"), {
        errcode: 13,
      })
    })

    assert.equal(
      refusal,
      "Uložit se nepovedlo. SQLITE_FULL: database or disk is full"
    )
  })

  it("lets an error of another kind through", async () => {
    await assert.rejects(
      refuseSave(async () => {
        throw new TypeError("a mistake of ours")
      })
    )
  })
})