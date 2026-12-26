import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Relative } from "../../data/relationships.server.ts"
import {
  writeDeletedRelationship,
  writeKeptRelationships,
  writeLostSiblings,
  writeRelationshipRestoration,
} from "./relationship-deletion-sentences.ts"

const toPlain = (text: string) => text.replaceAll("\u00A0", " ")

const toName = (first_name: string | null, last_name: string) => ({
  first_name,
  last_name,
})

const DELETED = {
  id: "row",
  note: null,
  personId: "anna",
  relativeId: "josef",
  type: "parent" as const,
}

const ANNA = { ...toName("Anna", "Nováková"), gender: "female" as const }
const JOSEF = { ...toName("Josef", "Novotný"), gender: "male" as const }
const LONG = { ...JOSEF, last_name: "Dlouhý ".repeat(25).trim() }

type People = Parameters<typeof writeDeletedRelationship>[1]

const PEOPLE: People = new Map<string, typeof ANNA | typeof JOSEF>([
  ["anna", ANNA],
  ["josef", JOSEF],
])
const PATH = "/persons/restore-relationship/anna/change"

type Restoration = Parameters<typeof writeRelationshipRestoration>[0]

const restore = (restoration: Partial<Restoration>) =>
  writeRelationshipRestoration(
    {
      ...DELETED,
      missingIds: [],
      outcome: "returned",
      people: PEOPLE,
      ...restoration,
    },
    PATH
  )

const readText = (restoration: Partial<Restoration>) =>
  toPlain(restore(restoration).text)

describe("the question before a relationship is deleted", () => {
  it("names those who stop being siblings, three of them at most", () => {
    const write = (count: number) =>
      toPlain(
        writeLostSiblings(
          {
            childId: "zdenek",
            siblings: Array.from({ length: count }, (_, index) =>
              toName(`Jan${index}`, "Kučera")
            ),
          } as Parameters<typeof writeLostSiblings>[0],
          "Zdeněk Hájek"
        )
      )
    const start = "V přehledu vztahů osoby Zdeněk Hájek už mezi sourozenci"
    assert.equal(
      write(1),
      `${start} nebude 1 osoba: Jan0 Kučera. Tahle osoba v archivu zůstane.`
    )
    assert.equal(
      write(2),
      `${start} nebudou 2 osoby: Jan0 Kučera, Jan1 Kučera. Tyto osoby v archivu zůstanou.`
    )
    const names = "Jan0 Kučera, Jan1 Kučera, Jan2 Kučera"
    assert.equal(
      write(4),
      `${start} nebudou 4 osoby: ${names} a 1 další. Tyto osoby v archivu zůstanou.`
    )
    assert.equal(
      write(8),
      `${start} nebude 8 osob: ${names} a 5 dalších. Tyto osoby v archivu zůstanou.`
    )
  })

  it("tells the other relationships of the two", () => {
    const others = (["step-parent", "sibling"] as const).map((type) => ({
      ...JOSEF,
      type,
    })) as Relative[]
    assert.equal(
      writeKeptRelationships(others.slice(0, 1), "Anna Nováková"),
      "Zapsaný zůstane i druhý vztah: Josef Novotný, nevlastní otec osoby Anna Nováková."
    )
    assert.equal(
      writeKeptRelationships(others, "Anna Nováková"),
      "Zapsané zůstanou i tyto vztahy: Josef Novotný, nevlastní otec osoby Anna Nováková; Josef Novotný, bratr osoby Anna Nováková."
    )
  })
})

describe("the message after a relationship is deleted and brought back", () => {
  it("names the two when they fit and are known", () => {
    assert.equal(
      writeDeletedRelationship(DELETED, PEOPLE),
      "Smazáno — vztah: Josef Novotný, otec osoby Anna Nováková"
    )
    const long = new Map([...PEOPLE, ["josef", LONG]])
    assert.equal(writeDeletedRelationship(DELETED, long), "Smazáno — vztah")

    const { action, notes, text, tone } = restore({})
    assert.equal(
      text,
      "Vráceno — vztah: Josef Novotný, otec osoby Anna Nováková"
    )
    assert.deepEqual([action, notes, tone], [undefined, undefined, "info"])
    assert.equal(readText({ people: long }), "Vráceno — vztah")
  })

  it("says who is not in the archive", () => {
    const missing = { outcome: "waiting" as const }
    assert.equal(
      readText({ ...missing, missingIds: ["josef"] }),
      "Vztah se nevrátil. Osoba Josef Novotný už v archivu není."
    )
    assert.equal(
      readText({ ...missing, missingIds: ["josef", "anna"] }),
      "Vztah se nevrátil. Osoby Josef Novotný a Anna Nováková už v archivu nejsou."
    )
    const people = new Map([["anna", ANNA]])
    assert.equal(
      readText({ ...missing, missingIds: ["josef"], people }),
      "Vztah se nevrátil. Jedna z obou osob už v archivu není."
    )
    assert.equal(
      readText({ ...missing, missingIds: ["josef", "anna"], people }),
      "Vztah se nevrátil. Ani jedna z obou osob už v archivu není."
    )
  })

  it("speaks of the note only when one was lost", () => {
    const again = { outcome: "written-again" as const }
    const start = "Tenhle vztah už je v archivu znovu zapsaný"
    const known = "Josef Novotný, otec osoby Anna Nováková"
    assert.equal(readText(again), `${start}: ${known}.`)
    assert.equal(
      readText({ ...again, note: "Z dopisu." }),
      `${start}: ${known}. Poznámka ze smazaného vztahu se nevrátila.`
    )
  })

  it("can be tried again where something can be corrected", () => {
    for (const refused of [
      { outcome: "circle" },
      { outcome: "other-partnership", otherType: "ex-spouse", type: "spouse" },
    ] as const) {
      const { action, notes, tone } = restore(refused)
      assert.equal(tone, "danger")
      assert.equal(action?.label, "Zkusit znovu")
      assert.equal(action?.path, PATH)
      assert.match(notes![0]!.text, /Máš na to hodinu od smazání vztahu\.$/)
    }
    assert.equal(
      readText({
        outcome: "other-partnership",
        otherType: "ex-spouse",
        type: "spouse",
      }),
      "Vztah se nevrátil. Tyhle dvě osoby už mají v archivu jiný vztah partnerů: Josef Novotný, bývalý manžel osoby Anna Nováková."
    )
    const people = new Map([...PEOPLE, ["josef", LONG]])
    assert.equal(
      readText({ outcome: "circle", people }),
      "Vztah se nevrátil. Kvůli vztahům, které mezitím přibyly, by byl někdo sám sobě předkem."
    )
  })
})