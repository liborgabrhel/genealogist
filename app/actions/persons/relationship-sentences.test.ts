import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDateSpan } from "../../utils/public/date-text.ts"
import { type SiblingKind } from "../../utils/public/relationship-types.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import {
  writeChangeRefusal,
  writeCircle,
  writeNote,
  writeRefusal,
  writeRoleRefusal,
  writeWarning,
} from "./relationship-sentences.ts"

const ALEX = { gender: null, name: "Alex Novotný" }
const PAIR = { personName: "Anna Nováková", relative: ALEX }

function writeAge(
  kind: "young-parent" | "old-parent",
  lowest: number,
  highest: number
) {
  const birth = readDateSpan("1900")!
  return writeWarning({
    kind,
    childId: "child",
    parentId: "parent",
    parentBirth: birth,
    childBirth: birth,
    ages: { lowest, highest },
  })
}

const writeParents = (count: number) =>
  writeWarning({
    kind: "third-parent",
    childId: "child",
    parentId: "parent",
    canBeStep: true,
    knownParents: Array.from({ length: count }, (_, index) => ({
      id: String(index),
      birth: null,
      death: null,
    })),
  } satisfies RelationshipWarning)

describe("what the checks of a relationship say", () => {
  it("names a duplicate as the archive has it, without a sex too", () => {
    const refusal = {
      reason: "duplicate",
      type: "spouse",
      isDerived: false,
    } as const
    assert.match(
      writeRefusal(refusal, { ...PAIR, type: "spouse" }),
      /^Vztah se neuložil, v archivu už je: Alex Novotný, v manželství s osobou Anna Nováková\. .* „Partner“/
    )
    assert.match(
      writeRefusal(refusal, { ...PAIR, type: "ex-spouse" }),
      /jiný vztah partnerů: Alex Novotný, v manželství .* jde zapsat jen jeden\./
    )
  })

  it("says from which side a circle would close", () => {
    assert.match(
      writeCircle({ ...PAIR, type: "parent" }),
      /potomkem osoby Anna Nováková, a nemůže tedy být i jejím rodičem\./
    )
    assert.match(
      writeCircle({ ...PAIR, type: "child" }),
      /předkem osoby Anna Nováková, a nemůže tedy být i jejím dítětem\./
    )
  })

  it("gives an age only when it is certain, and otherwise its limit", () => {
    const start = "při narození dítěte"
    assert.equal(
      writeAge("young-parent", 12, 12),
      `Rodiči bylo ${start} 12 let`
    )
    assert.equal(
      writeAge("young-parent", 11, 12),
      `Rodiči bylo ${start} nejvýš 12 let`
    )
    assert.equal(
      writeAge("old-parent", 83, 84),
      `Rodiči bylo ${start} aspoň 83 let`
    )
    assert.equal(
      writeAge("young-parent", 0, 1),
      `Rodiči byl ${start} nejvýš 1 rok`
    )
    assert.equal(writeAge("young-parent", 2, 2), `Rodiči byly ${start} 2 roky`)
    assert.equal(
      writeAge("young-parent", 0, 0),
      `Rodiči nebyl ${start} ani rok`
    )
  })

  it("counts the parents a child has", () => {
    assert.equal(writeParents(2), "Dítě už má zapsané dva rodiče")
    assert.equal(writeParents(3), "Dítě už má zapsané 3 rodiče")
    assert.equal(writeParents(5), "Dítě už má zapsaných 5 rodičů")
  })

  it("refuses a stepsibling with the parent who may be missing", () => {
    const refusal = { reason: "step-sibling" } as const
    const pair = { ...PAIR, type: "sibling" } as const
    const known =
      "Podle rodičů je Alex Novotný nevlastní sourozenec osoby Anna Nováková."
    const advice = "Pokud mají společného rodiče, doplň chybějící vztah k němu."
    assert.equal(
      writeRefusal(refusal, pair),
      `Vztah se neuložil. ${known} ${advice} Jinak vyber jinou osobu, nebo změň volbu „Sourozenec“ a vyber osobu znovu.`
    )
    assert.equal(
      writeChangeRefusal(refusal, pair),
      `Změna se neuložila. Platí původní volba. ${known} ${advice}`
    )
    assert.equal(
      writeRoleRefusal("sibling", refusal, PAIR),
      `„Sourozenec“: Podle rodičů jsou to nevlastní sourozenci. ${advice}`
    )
  })

  it("takes a half-sibling who is written down for a duplicate", () => {
    const refusal = {
      reason: "duplicate",
      type: "half-sibling",
      isDerived: false,
    } as const
    const pair = { ...PAIR, type: "sibling" } as const
    const known = "Alex Novotný, polorodý sourozenec osoby Anna Nováková"
    assert.ok(
      writeRefusal(refusal, pair).startsWith(
        `Vztah se neuložil, v archivu už je: ${known}. `
      )
    )
    assert.equal(
      writeChangeRefusal(refusal, pair),
      `Změna se neuložila. Platí původní volba. Tenhle vztah už v archivu je: ${known}.`
    )
  })
})

describe("the note about new siblings", () => {
  const write = (
    siblings: Partial<Record<SiblingKind, string[]>>,
    childId = "Anna"
  ) =>
    writeNote(
      {
        kind: "new-siblings",
        childId,
        siblings: {
          sibling: [],
          "half-sibling": [],
          "step-sibling": [],
          ...siblings,
        },
      },
      (id) => id
    ).replaceAll("\u00A0", " ")
  const start = "Archiv odvodil pro osobu Anna"

  it("names the only one with the reason", () => {
    assert.equal(
      write({ sibling: ["Eva"] }),
      `${start} dalšího sourozence: Eva. Mají společného rodiče.`
    )
    assert.equal(
      write({ "half-sibling": ["Eva"] }),
      `${start} polorodého sourozence: Eva. V archivu mají jen jednoho společného rodiče.`
    )
    assert.equal(
      write({ "step-sibling": ["Eva"] }),
      `${start} nevlastního sourozence: Eva. Rodič jedné osoby je nevlastním rodičem druhé.`
    )
  })

  it("counts more of them, each kind apart", () => {
    const five = ["Eva", "Jan", "Petr", "Marie", "Karel"]
    assert.equal(
      write({ sibling: ["Eva", "Jan"] }),
      `${start} 2 další sourozence. Mají společného rodiče.`
    )
    assert.equal(
      write({ sibling: five }),
      `${start} 5 dalších sourozenců. Mají společného rodiče.`
    )
    assert.equal(
      write({ "half-sibling": five }),
      `${start} 5 polorodých sourozenců.`
    )
    assert.equal(
      write({
        "half-sibling": ["Eva"],
        sibling: ["Petr", "Marie"],
        "step-sibling": ["Jan", "Karel", "Ota"],
      }),
      `${start} 2 další sourozence, 1 polorodého a 3 nevlastní.`
    )
  })

  it("leaves the names out when they do not fit", () => {
    const long = "Dlouhá ".repeat(20).trim()
    assert.equal(
      write({ "step-sibling": [long] }),
      `${start} 1 nevlastního sourozence.`
    )
    assert.equal(
      write({ "step-sibling": ["Eva"] }, `${long} ${long}`),
      "Archiv odvodil 1 nevlastního sourozence."
    )
  })

  it("asks to settle who is written down and may be only a stepsibling", () => {
    const doubt = (siblingIds: string[], childId = "Anna") =>
      writeNote({ kind: "doubtful-siblings", childId, siblingIds }, (id) => id)
    assert.equal(
      doubt(["Eva"]),
      "U osoby Anna je zapsaný sourozenec: Eva. Podle rodičů je ale nevlastní. Zkontroluj, co platí."
    )
    assert.equal(
      doubt(["Eva", "Jan"]),
      "Zkontroluj 2 zapsané sourozence u osoby Anna. Podle rodičů jsou nevlastní."
    )
    assert.equal(
      doubt(["Eva"], "Dlouhá ".repeat(30)),
      "Zkontroluj 1 zapsaného sourozence. Podle rodičů je nevlastní."
    )
  })
})