import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  writeChangeRefusal,
  writeRoleRefusal,
} from "./relationship-sentences.ts"

const JOSEF = { gender: "male", name: "Josef Novotný" } as const
const PAIR = { personName: "Anna Nováková", relative: JOSEF }
const START = "Změna se neuložila. Platí původní volba."

describe("why a relationship cannot become another one", () => {
  it("says what the archive has instead, and that nothing has changed", () => {
    const duplicate = { reason: "duplicate", isDerived: false } as const
    assert.equal(
      writeChangeRefusal(
        { ...duplicate, type: "parent" },
        { ...PAIR, type: "parent" }
      ),
      `${START} Tenhle vztah už v archivu je: Josef Novotný, otec osoby Anna Nováková.`
    )
    assert.equal(
      writeChangeRefusal(
        { ...duplicate, type: "ex-spouse" },
        { ...PAIR, type: "spouse" }
      ),
      `${START} Mezi těmito osobami může být jen jeden vztah partnerů. V archivu už je: Josef Novotný, bývalý manžel osoby Anna Nováková.`
    )
    assert.equal(
      writeChangeRefusal(
        { ...duplicate, isDerived: true, type: "sibling" },
        { ...PAIR, type: "sibling" }
      ),
      `${START} Josef Novotný a Anna Nováková už mají v archivu společného rodiče. Archiv je proto jako sourozence odvodí sám.`
    )
  })

  it("gives the reason to every role that cannot be chosen", () => {
    const write = (
      role: Parameters<typeof writeRoleRefusal>[0],
      refusal: Parameters<typeof writeRoleRefusal>[1]
    ) => writeRoleRefusal(role, refusal, PAIR)
    const duplicate = {
      reason: "duplicate",
      isDerived: false,
      type: "parent",
    } as const
    const cycle = { reason: "cycle" as const, line: [] }
    assert.deepEqual(
      [
        write("parent", cycle),
        write("child", cycle),
        write("sibling", { ...duplicate, isDerived: true, type: "sibling" }),
        write("partner", { ...duplicate, type: "spouse" }),
        write("parent", duplicate),
      ],
      [
        "„Rodič“: Josef Novotný je v archivu potomkem osoby Anna Nováková.",
        "„Dítě“: Josef Novotný je v archivu předkem osoby Anna Nováková.",
        "„Sourozenec“: Obě osoby už mají v archivu společného rodiče.",
        "„Partner“: Tyhle dvě osoby už mají v archivu jiný vztah partnerů.",
        "„Rodič“: Tenhle vztah už v archivu je.",
      ]
    )
  })
})