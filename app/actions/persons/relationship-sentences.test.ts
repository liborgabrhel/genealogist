import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDateSpan } from "../../utils/public/date-text.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import {
  writeCircle,
  writeNote,
  writeRefusal,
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

  it("names the only new sibling and counts more of them", () => {
    const write = (...siblingIds: string[]) =>
      writeNote(
        { kind: "new-siblings", childId: "Anna", siblingIds },
        (id) => id
      )

    assert.equal(
      write("Eva"),
      "Archiv odvodil pro osobu Anna dalšího sourozence: Eva. Mají společného rodiče."
    )
    assert.match(write("Eva", "Jan"), /Anna 2 další sourozence\. /)
    assert.match(
      write("Eva", "Jan", "Petr", "Marie", "Karel"),
      /Anna 5 dalších sourozenců\. /
    )
  })
})