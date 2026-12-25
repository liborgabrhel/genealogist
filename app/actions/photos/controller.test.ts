import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

const CONTENT = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255])

function photoForm(type: string) {
  const form = new FormData()
  form.set("name", "Svatba")
  form.set("typeToCreate.name", "rodinná")
  form.set("file", new File([CONTENT], "svatba.png", { type }))
  return form
}

describe("adding a photo", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  beforeEach(async () => {
    app = await startTestApp()
  })

  afterEach(() => app.close())

  it("saves the photo with its new type and lists it", async () => {
    const response = await app.post("/photos/add-photo", photoForm("image/png"))

    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), "/photos")
    assert.match(await (await app.get("/photos")).text(), /Svatba/)
    assert.match(await (await app.get("/photos/add-photo")).text(), /rodinná/)
  })

  it("refuses a file that is no image", async () => {
    const response = await app.post(
      "/photos/add-photo",
      photoForm("text/plain")
    )

    assert.equal(response.status, 400)
    assert.match(await response.text(), /Soubor musí být obrázek/)
  })

  it("refuses a new type without a name", async () => {
    const form = photoForm("image/png")
    form.set("typeToCreate.name", " ")
    const response = await app.post("/photos/add-photo", form)

    assert.equal(response.status, 400)
    assert.match(
      await response.text(),
      /aria-invalid[^>]*typeToCreate|typeToCreate\.name"[^>]*aria-invalid/
    )
    assert.match(await (await app.get("/photos")).text(), /žádné fotky/)
  })

  it("ties the error of a type that is gone to the choice of the type", async () => {
    await app.post("/photos/add-photo", photoForm("image/png"))
    const form = photoForm("image/png")
    form.delete("typeToCreate.name")
    form.set("typeToConnect", "missing")
    const page = await (await app.post("/photos/add-photo", form)).text()

    const [select = ""] = /<select[^>]*typeToConnect[^>]*>/.exec(page) ?? []
    const [, noteId] = /aria-describedby="([^"]*)"/.exec(select) ?? []
    assert.match(select, /aria-invalid="true"/)
    assert.match(
      page,
      new RegExp(`id="${noteId}"[^>]*><div>Vybraný typ už neexistuje`)
    )
  })

  it("returns the form with the reason when the file is over the limit", async () => {
    const form = photoForm("image/png")
    form.set(
      "file",
      new File([new Uint8Array(50 * 1024 * 1024 + 1)], "velká.png", {
        type: "image/png",
      })
    )
    const response = await app.post("/photos/add-photo", form)

    assert.equal(response.status, 413)
    // Without HTML, the script on the page would show nothing.
    assert.match(response.headers.get("Content-Type") ?? "", /^text\/html/)
    assert.match(await response.text(), /Soubor může mít nejvýš 50 MB/)
  })

  it("takes a person chosen twice once, and offers persons by last name", async () => {
    for (const [firstName, lastName] of [
      ["Zuzana", "Adamová"],
      ["Adam", "Zeman"],
    ] as const) {
      await app.post(
        "/persons/add-person",
        new URLSearchParams({ firstName, lastName })
      )
    }
    const page = await (await app.get("/photos/add-photo")).text()
    const [, personId = ""] =
      /<option value="([^"]+)">Adam Zeman/.exec(page) ?? []
    assert.ok(page.indexOf("Zuzana Adamová") < page.indexOf("Adam Zeman"))

    const form = photoForm("image/png")
    form.append("personsToConnect", personId)
    form.append("personsToConnect", personId)
    const response = await app.post("/photos/add-photo", form)

    assert.equal(response.status, 303)
  })

  it("returns the form when somebody chosen is gone, and keeps the others", async () => {
    await app.post(
      "/persons/add-person",
      new URLSearchParams({ firstName: "Adam", lastName: "Zeman" })
    )
    const [, personId = ""] =
      /<option value="([^"]+)">Adam Zeman/.exec(
        await (await app.get("/photos/add-photo")).text()
      ) ?? []
    const form = photoForm("image/png")
    form.append("personsToConnect", personId)
    form.append("personsToConnect", "gone")
    const response = await app.post("/photos/add-photo", form)
    const page = await response.text()

    assert.equal(response.status, 400)
    assert.match(page, /Ve výběru byl někdo, kdo už v archivu není\./)
    assert.match(
      page,
      new RegExp(`<option[^>]*value="${personId}"[^>]*selected`)
    )
    assert.match(page, /aria-label="Odebrat: Adam Zeman, /)
  })

  it("says that somebody chosen is gone beside what else is wrong", async () => {
    const form = photoForm("application/pdf")
    form.append("personsToConnect", "gone")
    const page = await (await app.post("/photos/add-photo", form)).text()

    assert.match(page, /Soubor musí být obrázek/)
    assert.match(page, /Ve výběru byl někdo, kdo už v archivu není\./)
  })

  it("says that nobody can be chosen while the archive is empty", async () => {
    const page = await (await app.get("/photos/add-photo")).text()

    assert.match(page, /V archivu nejsou žádné osoby\./)
    assert.doesNotMatch(page, /role="combobox"/)
  })

  it("refuses a form without a file and a type that already exists", async () => {
    await app.post("/photos/add-photo", photoForm("image/png"))
    const taken = await app.post("/photos/add-photo", photoForm("image/png"))
    const form = photoForm("image/png")
    form.delete("file")
    const missing = await app.post("/photos/add-photo", form)

    assert.equal(taken.status, 400)
    assert.match(await taken.text(), /Tento typ už existuje/)
    assert.equal(missing.status, 400)
    assert.match(await missing.text(), /<div>Vyber soubor<\/div>/)
  })
})