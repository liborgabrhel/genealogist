import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Restoration } from "../../data/person-deletion.server.ts"
import { writeRestoration } from "./restoration-sentences.ts"

const josef = { first_name: "Josef", last_name: "Novotný" }
const marie = { first_name: "Marie", last_name: "Novotná" }

function write(losses: Partial<Restoration>) {
  const { text, tone } = writeRestoration({
    person: josef,
    missingRelationships: 0,
    missingRelatives: [],
    unnamedRelatives: 0,
    clashingRelatives: [],
    missingLinks: 0,
    ...losses,
  })
  return { text: text.replaceAll("\u00A0", " "), tone }
}

describe("the message after a person was brought back", () => {
  it("leaves by itself only when nothing is missing", () => {
    assert.deepEqual(write({}), {
      text: "Vráceno — osoba Josef Novotný",
      tone: "info",
    })
    assert.equal(write({ missingLinks: 1 }).tone, "danger")
    assert.deepEqual(writeRestoration(null), {
      text: "Smazání už nejde vrátit.",
      tone: "danger",
    })
  })

  it("names those whose relationships are missing", () => {
    const sentences: [Partial<Restoration>, string][] = [
      [
        { missingRelationships: 1, missingRelatives: [marie] },
        "Chybí 1 vztah k osobě Marie Novotná, která už v archivu není.",
      ],
      [
        { missingRelationships: 2, missingRelatives: [marie, josef] },
        "Chybí 2 vztahy k osobám, které už v archivu nejsou: Marie Novotná, Josef Novotný.",
      ],
      [
        { missingRelationships: 1, unnamedRelatives: 1 },
        "Chybí 1 vztah k osobě, která už v archivu není.",
      ],
      [
        {
          missingRelationships: 2,
          missingRelatives: [marie],
          unnamedRelatives: 1,
        },
        "Chybí 2 vztahy k osobám, které už v archivu nejsou: Marie Novotná a 1 další.",
      ],
      [
        { missingRelationships: 2, unnamedRelatives: 2 },
        "Chybí 2 vztahy k osobám, které už v archivu nejsou.",
      ],
      [
        { missingLinks: 1 },
        "Chybí 1 připojení k události, fotce nebo dokumentu, který už v archivu není.",
      ],
      [
        { missingLinks: 5 },
        "Chybí 5 připojení k událostem, fotkám nebo dokumentům, které už v archivu nejsou.",
      ],
      [
        {
          missingRelationships: 1,
          missingRelatives: [marie],
          missingLinks: 2,
        },
        "Chybí 1 vztah k osobě Marie Novotná, která už v archivu není. Chybí i 2 připojení k událostem, fotkám nebo dokumentům.",
      ],
    ]
    for (const [losses, sentence] of sentences) {
      assert.equal(
        write(losses).text,
        `Vráceno — osoba Josef Novotný. ${sentence}`
      )
    }
  })

  it("gives up names before it gives up what is missing", () => {
    const relatives = Array.from({ length: 9 }, (_, index) => ({
      first_name: `Bohuslava${index}`,
      last_name: "Kratochvílová",
    }))
    const { text } = write({
      missingRelationships: 9,
      missingRelatives: relatives,
    })
    assert.ok(text.length <= 200)
    assert.match(text, /nejsou: Bohuslava0 Kratochvílová, .* a 5 dalších\.$/)

    const crowded = write({
      person: { first_name: "Marie", last_name: "Nováková-Černá ".repeat(3) },
      missingRelationships: 9,
      missingRelatives: relatives,
      missingLinks: 2,
    })
    assert.ok(crowded.text.length <= 200)
    assert.match(crowded.text, /Chybí 9 vztahů .*Chybí i 2 připojení/)

    const long = write({
      person: { first_name: null, last_name: "Dlouhá ".repeat(20).trim() },
      missingRelationships: 5,
      missingRelatives: relatives,
      missingLinks: 2,
    })
    assert.equal(
      long.text,
      "Osoba je zpátky v archivu. Chybí 5 vztahů a 2 připojení k událostem, fotkám nebo dokumentům."
    )
  })
})