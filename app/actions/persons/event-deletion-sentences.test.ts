import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type EventRestoration } from "../../data/event-deletion.server.ts"
import { type LifeEventKey } from "../../data/life-events.server.ts"
import { writeEventRestoration } from "./event-deletion-sentences.ts"

type Refusal = Partial<Extract<EventRestoration, { outcome: "refused" }>>

const readText = (restoration: EventRestoration) =>
  writeEventRestoration(restoration, "/again").text.replaceAll("\u00A0", " ")

const refuse = (refusal: Refusal, key: LifeEventKey = "death") =>
  readText({
    eventId: "event",
    key,
    linkedIds: [],
    living: [],
    outcome: "refused",
    repeated: [],
    ...refusal,
  })

const bringBack = (count: number, names: string[]) => {
  const { notes, text } = writeEventRestoration(
    {
      event: {
        name: null,
        owners: [],
        place: null,
        typeKey: null,
        typeName: "Setkání",
      },
      eventId: "event",
      linkedIds: ["somebody"],
      missing: { count, names },
      outcome: "returned",
    },
    "/again"
  )
  assert.equal(text, "Vráceno — událost Setkání")
  return notes?.map((note) => note.text.replaceAll("\u00A0", " "))
}

const listPeople = (count: number) =>
  Array.from(
    { length: count },
    (_, index) => `Bartoloměj Dlouhojmenný ${index}`
  )

describe("the message after an event was brought back", () => {
  it("says who is not in the archive, by name when it knows them all and they fit", () => {
    assert.equal(bringBack(0, []), undefined)
    assert.deepEqual(bringBack(1, ["Jan Malý"]), [
      "Chybí osoba Jan Malý, která už v archivu není.",
    ])
    assert.deepEqual(bringBack(1, []), [
      "Chybí 1 osoba, která už v archivu není.",
    ])
    assert.deepEqual(bringBack(2, ["Jan Malý", "Eva Malá"]), [
      "Chybí 2 osoby, které už v archivu nejsou: Jan Malý, Eva Malá.",
    ])
    assert.deepEqual(bringBack(2, ["Jan Malý"]), [
      "Chybí 2 osoby, které už v archivu nejsou.",
    ])
    assert.deepEqual(bringBack(12, listPeople(12)), [
      "Chybí 12 osob, které už v archivu nejsou.",
    ])
  })

  it("says who has another birth or death by now", () => {
    assert.equal(
      refuse({ repeated: ["Alois Malý"] }),
      "Událost se nevrátila. Alois Malý už má v archivu jiné vlastní úmrtí."
    )
    assert.equal(
      refuse({ repeated: ["Jan Malý", "Karel Malý", "Eva Malá"] }, "birth"),
      "Událost se nevrátila. Jan Malý, Karel Malý a Eva Malá už mají v archivu jiné vlastní narození."
    )
    assert.equal(
      refuse({ repeated: listPeople(9) }),
      "Událost se nevrátila. Jiné vlastní úmrtí už má v archivu 9 osob."
    )
  })

  it("says who is marked as living, and leaves out no reason", () => {
    assert.equal(
      refuse({ living: ["Alois Malý"] }),
      "Událost se nevrátila. U osoby Alois Malý je teď zapnuté „Žijící“."
    )
    assert.equal(
      refuse({ living: ["Jan Malý", "Eva Malá"], repeated: ["Alois Malý"] }),
      "Událost se nevrátila. Alois Malý už má v archivu jiné vlastní úmrtí. U osob Jan Malý a Eva Malá je teď zapnuté „Žijící“."
    )
    // The names of the longer list are the first to go.
    assert.equal(
      refuse({ living: listPeople(9), repeated: ["Alois Malý"] }),
      "Událost se nevrátila. Alois Malý už má v archivu jiné vlastní úmrtí. U 9 osob je teď zapnuté „Žijící“."
    )
    assert.equal(
      refuse({ living: listPeople(8), repeated: listPeople(9) }),
      "Událost se nevrátila. Jiné vlastní úmrtí už má v archivu 9 osob. U 8 osob je teď zapnuté „Žijící“."
    )
  })

  it("offers another try only where something can be corrected", () => {
    const { action, text } = writeEventRestoration(
      { eventId: "event", linkedIds: [], outcome: "nobody" },
      "/again"
    )
    assert.equal(action, undefined)
    assert.match(
      text,
      /V archivu už není nikdo z osob připojených k události\./
    )
  })
})