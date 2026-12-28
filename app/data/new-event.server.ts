import { type Database } from "remix/data-table"

import { type DateSpan } from "../utils/public/date-text.ts"
import { toSpanColumns } from "./date-columns.ts"
import { type EventRole } from "./event-columns.ts"
import { saveEventTypes } from "./event-types.server.ts"
import { newRow } from "./new-row.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type NewEvent = {
  /** The type stands in for a missing name. */
  name: string | null
  /** The name of the type; one that no type has makes a new type. */
  type: string
  date: DateSpan
  place: string | null
  note: string | null
  /** Those whose event it is. */
  ownerIds: string[]
  /** Those it is only related to. */
  relatedIds: string[]
}

/**
 * Writes an event with the links to its persons. Whose own death it is, is marked as living no more:
 * a recorded death says more than the switch (00c).
 *
 * @returns The id it was given.
 */
export async function createEvent(
  transaction: Database,
  event: NewEvent
): Promise<string> {
  const { date, name, note, ownerIds, place, relatedIds, type } = event
  const typeId = (await saveEventTypes(transaction, [type])).get(type)!
  const row = newRow()
  await transaction.create(events, {
    ...row,
    name,
    type_id: typeId,
    ...toSpanColumns(date),
    place,
    note,
  })
  await transaction.createMany(personEvents, [
    ...ownerIds.map((id) => toLink(id, row.id, "own")),
    ...relatedIds.map((id) => toLink(id, row.id, "related")),
  ])

  const { key } = (await transaction.find(eventTypes, typeId))!
  if (key === "death") {
    for (const id of ownerIds) {
      await transaction.update(persons, id, {
        is_alive: false,
        updated_at: row.updated_at,
      })
    }
  }
  return row.id
}

const toLink = (personId: string, eventId: string, role: EventRole) => ({
  person_id: personId,
  event_id: eventId,
  role,
})