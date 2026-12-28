import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type RecordedLifeEvent } from "../../data/life-events.server.ts"
import { readDateSpan } from "../../utils/public/date-text.ts"
import { describeRecorded, describeRemoval } from "./life-event-sentences.ts"

const KAREL = { id: "karel", name: "Karel Novák" }
const EVA = { id: "eva", name: "Eva Nováková" }

const event = (more: Partial<RecordedLifeEvent> = {}): RecordedLifeEvent => ({
  id: "event",
  name: null,
  hasNote: false,
  date: readDateSpan("2. 11. 2019")!,
  place: "Praha 6",
  coOwners: [],
  unplaced: [],
  hasRelated: false,
  ...more,
})

const remove = (more?: Partial<RecordedLifeEvent>) =>
  describeRemoval(event(more)).replaceAll("\u00A0", " ")

describe("what the form says about a recorded event", () => {
  it("names it and those it belongs to as well", () => {
    assert.deepEqual(describeRecorded("birth", event()), [])

    const rest =
      "Změna data nebo místa se projeví u všech. Když smažeš datum i místo, událost se odebere jen osobě, kterou upravuješ."
    assert.deepEqual(
      describeRecorded(
        "birth",
        event({ coOwners: [KAREL], name: "Narození syna Petra" })
      ),
      [
        "Název události v archivu: „Narození syna Petra“.",
        `Narození patří i osobě Karel Novák. ${rest}`,
      ]
    )
    assert.deepEqual(
      describeRecorded("death", event({ coOwners: [KAREL, EVA] })),
      [`Úmrtí patří i těmto osobám: Karel Novák, Eva Nováková. ${rest}`]
    )
  })

  it("says what of a death is deleted", () => {
    assert.equal(
      remove(),
      "Uložením se smaže zapsané úmrtí: 2. 11. 2019, Praha 6. Vrátit to nepůjde."
    )
    assert.equal(
      remove({ date: readDateSpan("")!, place: null }),
      "Uložením se smaže zapsané úmrtí: datum neznámé. Vrátit to nepůjde."
    )
    assert.equal(
      remove({ hasNote: true, hasRelated: true, name: "Padl" }),
      "Uložením se smaže celá událost úmrtí i s názvem a poznámkou: 2. 11. 2019, Praha 6. Událost zmizí i u všech osob, se kterými souvisí. Vrátit to nepůjde."
    )
    assert.equal(
      remove({ hasNote: true }),
      "Uložením se smaže celá událost úmrtí i s poznámkou: 2. 11. 2019, Praha 6. Vrátit to nepůjde."
    )
    assert.equal(
      remove({ hasRelated: true }),
      "Uložením se smaže celá událost úmrtí: 2. 11. 2019, Praha 6. Událost zmizí i u všech osob, se kterými souvisí. Vrátit to nepůjde."
    )
  })

  it("says whose a death stays", () => {
    const start = "Uložením se úmrtí této osobě odebere: 2. 11. 2019, Praha 6."
    const end =
      "Úmrtí můžeš znovu připojit, když ho upravíš na časové ose osoby"
    assert.equal(
      remove({ coOwners: [KAREL], hasNote: true }),
      `${start} Osobě Karel Novák zůstane. ${end} Karel Novák.`
    )
    assert.equal(
      remove({ coOwners: [KAREL, EVA] }),
      `${start} Těmto osobám zůstane: Karel Novák, Eva Nováková. ${end} Karel Novák.`
    )
    assert.equal(
      remove({ unplaced: [EVA] }),
      `${start} Událost v archivu zůstane. ${end} Eva Nováková.`
    )
  })
})