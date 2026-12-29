import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDateSpan } from "../utils/public/date-text.ts"
import { type ArchiveEvent } from "./archive-events.server.ts"
import {
  countChoices,
  type EventFilter,
  matchesFilter,
  NO_FILTER,
} from "./event-filter.ts"

const TYPES = ["Křest", "Narození", "Pohřeb", "Sňatek"].map((name) => ({
  id: name.toLowerCase(),
  name,
}))

function event(
  typeId: string,
  date: string,
  isLeftUndated = false
): ArchiveEvent {
  return {
    id: `${typeId} ${date} ${isLeftUndated}`,
    name: null,
    type: { id: typeId, key: null, name: typeId },
    date: readDateSpan(date)!,
    isLeftUndated,
    place: null,
    description: null,
    note: null,
  }
}

const EVENTS = [
  event("narození", "1901"),
  event("narození", "1938?"),
  event("narození", "neznámé"),
  event("sňatek", "1923"),
  event("sňatek", "neznámé", true),
  event("křest", "1940–?"),
]

const find = (filter: Partial<EventFilter>) =>
  EVENTS.filter((found) =>
    matchesFilter(found, { ...NO_FILTER, ...filter })
  ).map(({ id }) => id.replace(/ (true|false)$/, ""))

const count = (filter: Partial<EventFilter>) =>
  countChoices(EVENTS, TYPES, { ...NO_FILTER, ...filter })

describe("the filter of events", () => {
  it("takes every event as long as nothing is chosen", () => {
    assert.equal(find({}).length, EVENTS.length)
  })

  it("asks for a date nobody knows, an estimate too, but not for one left so", () => {
    assert.deepEqual(find({ isDateMissing: true }), [
      "narození 1938?",
      "narození neznámé",
    ])
  })

  it("asks for all that is chosen at once", () => {
    assert.deepEqual(
      find({ typeId: "narození", fromYear: 1930, isDateMissing: true }),
      ["narození 1938?"]
    )
    assert.deepEqual(find({ typeId: "sňatek", isDateMissing: true }), [])
  })
})

describe("the counts beside the filter", () => {
  it("name the types in use, the most used first", () => {
    assert.deepEqual(count({}).types, [
      { count: 3, id: "narození", name: "Narození" },
      { count: 2, id: "sňatek", name: "Sňatek" },
      { count: 1, id: "křest", name: "Křest" },
    ])
  })

  it("say what each type would find, and keep their order", () => {
    assert.deepEqual(
      count({ fromYear: 1920, toYear: 1930, typeId: "narození" }).types.map(
        (type) => [type.id, type.count]
      ),
      [
        ["narození", 0],
        ["sňatek", 1],
        ["křest", 0],
      ]
    )
  })

  it("keep a chosen type nothing uses", () => {
    assert.deepEqual(count({ typeId: "pohřeb" }).types.at(-1), {
      count: 0,
      id: "pohřeb",
      name: "Pohřeb",
    })
  })

  it("say how many dates are missing, whether that is chosen or not", () => {
    assert.equal(count({}).dateMissing, 2)
    assert.equal(count({ isDateMissing: true }).dateMissing, 2)
    assert.equal(count({ fromYear: 1930 }).dateMissing, 1)
    assert.equal(count({ typeId: "sňatek" }).dateMissing, 0)
  })

  it("say what only a range leaves out for having no year", () => {
    assert.equal(count({}).withoutYear, 0)
    assert.equal(count({ toYear: 1900 }).withoutYear, 2)
    assert.equal(count({ toYear: 1900, typeId: "sňatek" }).withoutYear, 1)
    assert.equal(count({ toYear: 1900, isDateMissing: true }).withoutYear, 1)
  })
})