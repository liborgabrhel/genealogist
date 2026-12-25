import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"

describe("the relatives of a person in the pages", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  async function get(path: string) {
    const request = new Request(new URL(path, ORIGIN), {
      headers: { Accept: "text/html" },
    })
    return (await app.fetch(request)).text()
  }

  const toText = (html = "") =>
    html
      .replaceAll(/<[^>]*>/g, "")
      .replaceAll(/\s+/g, " ")
      .trim()

  /** The texts of the cells in the row of the person. */
  async function readCells(id: string) {
    const page = await get("/persons")
    const row = page
      .match(/<tr[^>]*>.*?<\/tr>/gs)
      ?.find((html) => html.includes(`/edit-person/${id}"`))
    return [...(row ?? "").matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map(([, cell]) =>
      toText(cell)
    )
  }

  it("has the known parents in the last column of the list", async () => {
    const parents = {
      "anna-novakova": "rodiče: Josef Novotný, Marie Novotná",
      "zdenek-hajek": "rodiče: Vilém Kučera, Antonín Hájek, Růžena Hájková",
      "marie-novotna": "rodič: Václav Dvořák, další rodič neuveden",
      "frantisek-maly": "rodič: Anna Malá, další rodič neuveden",
      // The column says what he is, so his name is enough.
      "vaclav-dvorak": "rodič: Dvořák, další rodič neuveden",
      "antonin-novotny": "rodiče neuvedeni",
    }
    for (const [id, text] of Object.entries(parents)) {
      assert.equal((await readCells(id)).at(-1), text, id)
    }
  })

  it("tell somebody without a first name in the link of the list", async () => {
    const names = {
      maly: "Malý, otec osoby Alois Malý",
      mala: "Malá, manželka osoby Antonín Novotný",
      dvorak: "Dvořák, rodič osoby Václav Dvořák",
      novotna: "Novotná, dcera osoby Josef Novotný",
      novotny: "Novotný, bratr osoby Antonín Novotný",
      horak: "Horák, dříve v partnerském vztahu s osobou Eva Nováková",
      benes: "Beneš, křestní jméno neuvedeno",
    }
    const page = await get("/persons")
    for (const [id, name] of Object.entries(names)) {
      const link = new RegExp(`<a[^>]*/edit-person/${id}"[^>]*>(.*?)</a>`, "s")
      assert.equal(toText(link.exec(page)?.[1]), name)
    }
  })

  it("tell which person is open, but not in the question before a change is lost", async () => {
    const page = await get("/persons/edit-person/maly")

    assert.match(toText(page), /Malý \(otec osoby Alois Malý\) · /)
    assert.match(page, /Změny u osoby Malý se neuloží\./)
    assert.match(
      toText(await get("/persons/edit-person/benes")),
      /Upravit osobu ?Beneš · /
    )
  })

  it("tell whose a shared birth is too", async () => {
    assert.match(
      await get("/persons/edit-person/antonin-novotny"),
      /Narození patří i osobě Novotný \(bratr osoby Antonín Novotný\)\./
    )
  })

  it("tell them where a person or an event is chosen", async () => {
    assert.match(
      await get("/photos/add-photo"),
      /<option[^>]*>Malý \(otec osoby Alois Malý, [^<]*\)<\/option>/
    )
    assert.match(
      await get("/persons/add-person"),
      /<option[^>]*>Úmrtí: Malý \(otec osoby Alois Malý\) \(1901\)<\/option>/
    )
  })
})