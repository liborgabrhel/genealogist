import { and, type Database, eq } from "remix/data-table"

import { writePersonName } from "../utils/public/person-name.ts"
import { type EventTypeKey } from "./event-columns.ts"
import { compareNames } from "./person-order.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type EventSummary = {
  /** Its own name; the type stands in for a missing one. */
  name: string | null
  typeName: string
  /** What the app knows the type by; `null` for one somebody has written. */
  typeKey: EventTypeKey | null
  place: string | null
  /** Those whose event it is. */
  owners: { id: string; name: string }[]
}

/** What an event is, to say it in a sentence; `undefined` when there is none with the id. */
export async function findEventSummary(
  database: Database,
  id: string
): Promise<EventSummary | undefined> {
  const [event] = await database
    .query(events)
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(eq(events.id, id))
    .select({
      name: events.name,
      place: events.place,
      typeKey: eventTypes.key,
      typeName: eventTypes.name,
    })
    .all()
  if (event === undefined) return undefined
  const owners = await database
    .query(personEvents)
    .join(persons, eq(personEvents.person_id, persons.id))
    .where(and(eq(personEvents.event_id, id), eq(personEvents.role, "own")))
    .select({
      first_name: persons.first_name,
      id: persons.id,
      last_name: persons.last_name,
    })
    .orderBy(persons.id)
    .all()
  return {
    ...event,
    owners: owners
      .toSorted(compareNames)
      .map(({ first_name, id: ownerId, last_name }) => ({
        id: ownerId,
        name: writePersonName(first_name, last_name),
      })),
  }
}