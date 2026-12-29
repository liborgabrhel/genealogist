import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { readDateSpan } from "../utils/public/date-text.ts"
import { type ArchiveEvent } from "./archive-events.server.ts"
import { type EventOrder, sortEvents } from "./event-order.ts"

function event(
  id: string,
  date: string,
  typeName = "Setkání",
  place: string | null = null
): ArchiveEvent {
  return {
    id,
    name: null,
    type: { id: typeName, key: null, name: typeName },
    date: readDateSpan(date)!,
    isLeftUndated: false,
    place,
    description: null,
    note: null,
  }
}

const sort = (
  events: ArchiveEvent[],
  by: EventOrder["sort"],
  isDescending = false
) => sortEvents(events, { isDescending, sort: by }).map(({ id }) => id)

describe("the order of events", () => {
  it("by the date has what has no year last in both directions", () => {
    const events = [
      event("unknown", "neznámé"),
      event("later", "1950"),
      event("earlier", "1900"),
    ]
    assert.deepEqual(sort(events, "date"), ["earlier", "later", "unknown"])
    assert.deepEqual(sort(events, "date", true), [
      "later",
      "earlier",
      "unknown",
    ])
  })

  it("by the type is Czech, and the oldest first in each in both directions", () => {
    const events = [
      event("wedding", "1900", "Sňatek"),
      event("newer baptism", "1950", "Křest"),
      event("older baptism", "1910", "Křest"),
      event("chronicle", "1900", "Chalupaření"),
      event("house", "1900", "Dům"),
    ]
    assert.deepEqual(sort(events, "type"), [
      "house",
      "chronicle",
      "older baptism",
      "newer baptism",
      "wedding",
    ])
    assert.deepEqual(sort(events, "type", true), [
      "wedding",
      "older baptism",
      "newer baptism",
      "chronicle",
      "house",
    ])
  })

  it("by the place has what has none last in both directions", () => {
    const events = [
      event("nowhere", "1900"),
      event("second", "1900", "Sňatek", "Kolín"),
      event("first", "1950", "Sňatek", "Čáslav"),
    ]
    assert.deepEqual(sort(events, "place"), ["first", "second", "nowhere"])
    assert.deepEqual(sort(events, "place", true), [
      "second",
      "first",
      "nowhere",
    ])
  })
})