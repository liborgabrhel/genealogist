import { and, type Database, eq } from "remix/data-table"

import { writePersonName } from "../utils/public/person-name.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type EventSummary = {
  /** Its own name; the type stands in for a missing one. */
  name: string | null
  typeName: string
  place: string | null
  /** The names of those whose event it is. */
  ownerNames: string[]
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
      typeName: eventTypes.name,
    })
    .all()
  if (event === undefined) return undefined
  const owners = await database
    .query(personEvents)
    .join(persons, eq(personEvents.person_id, persons.id))
    .where(and(eq(personEvents.event_id, id), eq(personEvents.role, "own")))
    .select({ firstName: persons.first_name, lastName: persons.last_name })
    .orderBy(persons.last_name)
    .orderBy(persons.first_name)
    .all()
  return {
    ...event,
    ownerNames: owners.map(({ firstName, lastName }) =>
      writePersonName(firstName, lastName)
    ),
  }
}