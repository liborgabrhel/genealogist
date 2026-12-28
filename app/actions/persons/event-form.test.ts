import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type EventRecord } from "../../data/event-record.server.ts"
import { type EventTypeListItem } from "../../data/event-types.server.ts"
import { readDateSpan, writeDateSpan } from "../../utils/public/date-text.ts"
import {
  dropMissingPersons,
  parseEventCorrection,
  readEventValues,
  toRecordedValues,
} from "./event-form.ts"

const TYPES: EventTypeListItem[] = [
  { id: "type-birth", key: "birth", name: "Narození" },
  { id: "type-meeting", key: null, name: "Setkání" },
]

/** An older birth: its date is a span, and nobody has placed Eva. */
const RECORDED: EventRecord = {
  id: "event",
  name: null,
  type: { key: "birth", name: "Narození" },
  date: readDateSpan("1838–1842")!,
  place: "Kolín",
  description: null,
  note: null,
  ownerIds: ["anna"],
  relatedIds: ["karel"],
  unplacedIds: ["eva"],
  updatedAt: "2026-12-01T00:00:00.000Z",
}

const FIELDS: [string, string][] = [
  ["type", "Narození"],
  ["name", ""],
  ["date", "1838–1842"],
  ["place", "Kolín"],
  ["note", ""],
]

function toFormData(fields: [string, string][]): FormData {
  const formData = new FormData()
  for (const [name, value] of fields) formData.append(name, value)
  return formData
}

const correct = (fields: [string, string][], recorded = RECORDED) =>
  parseEventCorrection(toFormData([...FIELDS, ...fields]), TYPES, recorded)

/** The same form with another text in one of its fields. */
const correctField = (name: string, value: string) =>
  parseEventCorrection(
    toFormData([
      ...FIELDS.map(([field, text]): [string, string] => [
        field,
        field === name ? value : text,
      ]),
      ["owners", "anna"],
    ]),
    TYPES,
    RECORDED
  )

describe("the form of a recorded event", () => {
  it("is filled in with what the archive has", () => {
    const values = toRecordedValues(RECORDED)
    assert.equal(values.type, "Narození")
    assert.equal(values.place, "Kolín")
    assert.deepEqual(values.owners, ["anna"])
    assert.deepEqual(values.related, ["karel"])
    assert.deepEqual(values.placements, { eva: "unplaced" })
    assert.ok(!("description" in values))
  })

  it("asks for a description only where there is one", () => {
    const values = toRecordedValues({
      ...RECORDED,
      description: "Starší popis",
    })
    assert.equal(values.description, "Starší popis")
  })

  it("has a word for a date nobody knows, which it can read back", () => {
    const { date } = toRecordedValues({
      ...RECORDED,
      date: readDateSpan("neznámé")!,
    })
    assert.equal(date, "neznámé")
  })

  it("drops whoever is not in the archive any more", () => {
    const values = dropMissingPersons(toRecordedValues(RECORDED), [])
    assert.deepEqual(
      [values.owners, values.related, values.placements],
      [[], [], {}]
    )
  })
})

describe("reading a correction of an event", () => {
  it("keeps a date that is not touched, though a new birth could not have it", () => {
    const kept = correct([["owners", "anna"]])
    assert.deepEqual(kept.errors, {})
    assert.equal(writeDateSpan(kept.correction!.date), "1838–1842")

    assert.ok("date" in correctField("date", "1838–1843").errors)
  })

  it("judges the date again when the type changes", () => {
    const recorded = { ...RECORDED, type: { key: null, name: "Setkání" } }
    assert.ok("date" in correct([["owners", "anna"]], recorded).errors)
  })

  it("leaves whoever is not placed and reads where the others belong", () => {
    const { correction, placedIds } = correct([
      ["owners", "anna"],
      ["placement.eva", "unplaced"],
      ["placement.jan", "own"],
      ["placement.ema", "related"],
      ["placement.ota", "removed"],
    ])
    assert.deepEqual(correction!.ownerIds, ["anna", "jan"])
    assert.deepEqual(correction!.relatedIds, ["ema"])
    assert.deepEqual(correction!.unplacedIds, ["eva"])
    assert.deepEqual(placedIds, ["jan", "ema"])
  })

  it("takes a field over the answer beside a name", () => {
    const fields: [string, string][] = [
      ["related", "eva"],
      ["placement.eva", "own"],
    ]
    const { correction } = correct(fields)
    assert.deepEqual(correction!.ownerIds, [])
    assert.deepEqual(correction!.relatedIds, ["eva"])
    assert.deepEqual(readEventValues(toFormData(fields)).placements, {})
  })

  it("leaves somebody as they are when the answer is none it knows", () => {
    const { correction } = correct([["placement.eva", "neco"]])
    assert.deepEqual(correction!.unplacedIds, ["eva"])
  })

  it("wants one person, and somebody nobody has placed is enough", () => {
    assert.deepEqual(correct([["placement.eva", "unplaced"]]).errors, {})
    assert.deepEqual(correct([["placement.eva", "removed"]]).errors, {
      owners: ["Nech u události aspoň jednu osobu."],
    })
    assert.deepEqual(correct([]).errors, {
      owners: ["Vyber aspoň jednu osobu v kterémkoli z obou polí."],
    })
  })

  it("empties a description, and says nothing of one it was not asked for", () => {
    const owner: [string, string] = ["owners", "anna"]
    assert.ok(!("description" in correct([owner]).correction!))
    const { correction } = correct([owner, ["description", " "]])
    assert.equal(correction!.description, null)
  })
})