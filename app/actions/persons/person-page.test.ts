import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakePerson,
} from "../../fake/fake-archive.ts"
import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const JANA: FakePerson = {
  key: "jana",
  firstName: "Jana",
  gender: "female",
  isAlive: true,
  lastName: "Zkušební",
  parents: [],
}

describe("the page of a person", () => {
  const readPage = async (
    path: string,
    archive: FakeArchive = NOVOTNY_FAMILY
  ) => {
    const app = await createFakeGenealogist(archive, "test")
    const address = new URL(`/persons/${path}`, "http://localhost")
    const response = await app.fetch(
      new Request(address, { headers: { Accept: "text/html" } })
    )
    const page = await response.text()
    app.close()
    assert.equal(response.status, 200)
    return page.slice(page.indexOf("<main")).replaceAll("&amp;", "&")
  }

  /** What is read on it, each piece of text apart by a bar. */
  const readText = (page: string) =>
    page
      .replaceAll(/<[^>]*>/g, "|")
      .replaceAll(/\|[|\s]*/g, "|")
      .replaceAll("\u00A0", " ")

  const readLinks = (page: string, href: string) =>
    [...page.matchAll(/<a(?=[^>]* href="([^"]*)")[^>]*>(.*?)<\/a>/gs)]
      .filter(([, target]) => target === href)
      .map(([, , content]) =>
        content!.replaceAll(/<[^>]*>/g, "").replaceAll("\u00A0", " ")
      )

  it("says who the person is and what the archive has about them", async () => {
    const text = readText(await readPage("anna-novakova"))

    for (const part of [
      "|Anna Nováková|roz.|rodné příjmení|Novotná|Zemřelá · 85 let|",
      "|Narození|14. 3. 1934 · Kutná Hora|Úmrtí|2. 11. 2019 · Praha|",
      "|Pohlaví|Žena|Profese|Učitelka|Národnost|česká|",
      "|Vyznání|římskokatolické|Neuvedeno|etnická příslušnost|",
      "|Poznámka|Podle vzpomínek Evy učila Anna",
    ]) {
      assert.ok(text.includes(part), part)
    }
  })

  it("tells their events in order, with the age and what is not certain", async () => {
    const text = readText(await readPage("anna-novakova"))
    const entries = [
      "|Časová osa|8 událostí|Přidat událost|k osobě Anna Nováková|14. 3. 1934|Narození|Kutná Hora|",
      "|1940–1948|6–14 let|",
      "|1957?|datum neznámé, odhad pro řazení 1957|odhad pro řazení|~23 let|Sňatek: |Jiří Novák|",
      "|28 let|Narození: |Eva Nováková|související|Praha|",
      "|2. 11. 2019|85 let|Úmrtí|Praha|",
      // Nobody grows older after their death.
      "|8. 11. 2019|Pohřeb|Kutná Hora, městský hřbitov|Hrob 4/112,",
    ]
    const places = entries.map((entry) => text.indexOf(entry))
    for (const [index, place] of places.entries()) {
      assert.ok(place > (places[index - 1] ?? -1), entries[index])
    }
  })

  it("has an age of the living, and none where the person may have been dead", async () => {
    const readAges = async (isAlive: boolean) => {
      const text = readText(
        await readPage("jana", {
          ...EMPTY_ARCHIVE,
          events: [
            { date: "1868", persons: ["jana"], type: "birth" },
            { date: "1890", persons: ["jana"], type: "Zaměstnání" },
            { date: "1990", persons: [], related: ["jana"], type: "Sraz" },
          ],
          persons: [{ ...JANA, isAlive }],
        })
      )
      return [...text.matchAll(/~?\d+ let/g)].map(([age]) => age)
    }
    assert.deepEqual(await readAges(true), ["22 let", "122 let"])
    assert.deepEqual(await readAges(false), ["22 let"])
  })

  it("says when nobody has said whose an event is, and who else is linked to it", async () => {
    const text = readText(await readPage("vojtech-novotny"))
    assert.ok(
      text.includes(
        "|Rodinný sraz v Křeseticích|zařazení neuvedeno|Setkání · Křesetice · další připojená osoba: |Helena Novotná|"
      )
    )

    const owned = readText(await readPage("terezie-novotna"))
    assert.ok(
      owned.includes(
        "|Padl na frontě|související|Úmrtí · Halič · patří osobě |Alois Malý|"
      )
    )
    assert.ok(owned.includes("|Úmrtí: |Rozálie Malá|zařazení neuvedeno|"))
    assert.ok(
      owned.includes(
        "|Stěhování|související|Sedlec · neuvedeno, čí je to událost · další připojená osoba: |Antonín Novotný|"
      )
    )
  })

  it("keeps a birth that twins share theirs, and names the other one beside it", async () => {
    const text = readText(await readPage("antonin-novotny"))
    assert.ok(
      text.includes(
        "|Narození|Křesetice · patří i osobě |Novotný (bratr osoby Antonín Novotný)|"
      )
    )
  })

  it("has a row for whoever is written down and a number for the other siblings", async () => {
    const text = readText(await readPage("anna-novakova"))
    assert.match(
      text,
      /\|Rodiče\|JN\|Josef Novotný\|otec · \|1902–1978\|.*\|Partneři\|JN\|Jiří Novák\|manžel · .*\|Děti\|/
    )
    assert.match(text, /\|Sourozenci\|Podle rodičů: \|8 sourozenců\|, jména/)
    assert.ok(!text.includes("další rodič neuveden"))

    const sibling = readText(await readPage("novotny"))
    assert.match(sibling, /\|Rodiče\|rodiče neuvedeni\|/)
    assert.match(sibling, /\|Sourozenci\|AN\|Antonín Novotný\|bratr · /)
  })

  it("counts each kind of siblings, the stepsiblings apart", async () => {
    const page = await readPage("zdenek-hajek")
    const overview = "/persons/relationships/zdenek-hajek"
    assert.deepEqual(readLinks(page, `${overview}#siblings`), [
      "1 sourozenec a 1 polorodý, jména a společní rodiče",
    ])
    assert.deepEqual(readLinks(page, `${overview}#step-siblings`), [
      "2 nevlastní sourozenci, jména a kdo je komu nevlastním rodičem",
    ])
    assert.match(
      readText(await readPage("pavel-maly")),
      /\|František Novotný\|podle rodičů nevlastní\|bratr · /
    )
  })

  it("speaks of one parent when the only sibling is a half-sibling", async () => {
    const parents = ["mother", "jana-father", "eva-father"]
    const page = await readPage("jana", {
      ...EMPTY_ARCHIVE,
      persons: [
        ...parents.map((key) => ({ ...JANA, key })),
        { ...JANA, parents: ["mother", "jana-father"] },
        { ...JANA, key: "eva", parents: ["mother", "eva-father"] },
      ],
    })
    assert.deepEqual(readLinks(page, "/persons/relationships/jana#siblings"), [
      "1 polorodý sourozenec, jméno a společný rodič",
    ])
  })

  it("declines the number of siblings", async () => {
    const siblings = (count: number): FakeArchive => ({
      ...EMPTY_ARCHIVE,
      persons: [
        { ...JANA, key: "mother" },
        ...Array.from({ length: count + 1 }, (_, index) => ({
          ...JANA,
          key: index === 0 ? "jana" : `sibling-${index}`,
          parents: ["mother"],
        })),
      ],
    })
    for (const [count, link] of [
      [1, "1 sourozenec, jméno a společní rodiče"],
      [2, "2 sourozenci, jména a společní rodiče"],
      [5, "5 sourozenců, jména a společní rodiče"],
    ] as const) {
      const page = await readPage("jana", siblings(count))
      const names = "/persons/relationships/jana#siblings"
      assert.deepEqual(readLinks(page, names), [link])
    }
  })

  it("leads to the overview only when a relationship is written down", async () => {
    const overview = "/persons/relationships/anna-novakova"
    assert.deepEqual(readLinks(await readPage("anna-novakova"), overview), [
      "Upravit vztahy osoby Anna Nováková",
    ])
    assert.deepEqual(
      readLinks(await readPage("b-dvorak"), "/persons/relationships/b-dvorak"),
      []
    )
  })

  it("leads from what is missing to where it is filled in", async () => {
    const form = "/persons/edit-person/bozena-novotna"
    assert.deepEqual(readLinks(await readPage("bozena-novotna"), form), [
      "Upravit osobu",
      "datum neznámé, doplnit datum úmrtí",
      "místo neuvedeno, doplnit místo úmrtí",
      "etnická příslušnost, vyznání, poznámka, doplnit údaje",
    ])

    const unnamed = await readPage("benes")
    assert.deepEqual(readLinks(unnamed, "/persons/edit-person/benes"), [
      "Upravit osobu",
      "křestní jméno neuvedeno, doplnit křestní jméno",
      "neuvedeno, doplnit narození",
      "místo neuvedeno, doplnit místo úmrtí",
      "národnost, etnická příslušnost, vyznání, poznámka, doplnit údaje",
    ])

    const parent = "/persons/add-relationship/antonin-novotny"
    const antonin = await readPage("antonin-novotny")
    assert.deepEqual(readLinks(antonin, parent), ["Přidat vztah"])
    assert.deepEqual(readLinks(antonin, `${parent}?role=parent`), [
      "rodiče neuvedeni, přidat rodiče",
    ])
  })

  it("says so when there is nothing to tell", async () => {
    const text = readText(
      await readPage("jana", { ...EMPTY_ARCHIVE, persons: [JANA] })
    )
    assert.ok(text.includes("|Žijící|Narození|neuvedeno|"))
    assert.ok(
      text.includes(
        "|Časová osa|Přidat událost|k osobě Jana Zkušební|Zatím tu nejsou žádné události.|"
      )
    )
    assert.ok(text.includes("|Zatím tu nejsou žádné vztahy.|"))
    // The living have no gap where a death would be, and no card without a note.
    assert.ok(!text.includes("|Úmrtí|"))
    assert.ok(!text.includes("|Poznámka|"))
  })

  it("leads to the tree of the same person and to deleting them", async () => {
    const page = await readPage("anna-novakova")
    assert.deepEqual(readLinks(page, "/tree/anna-novakova"), [
      "Rodokmen osoby Anna Nováková",
    ])
    assert.deepEqual(readLinks(page, "/persons/delete-person/anna-novakova"), [
      "Smazat osobu",
    ])
  })
})