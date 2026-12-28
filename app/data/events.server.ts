import { and, type Database, eq, inList, isNull } from "remix/data-table"

import { compareDateSpans } from "../utils/partial-date.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { writePersonName } from "../utils/public/person-name.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { type EventTypeKey } from "./event-columns.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type EventListItem = {
  id: string
  /** Its own name, or its type with those whose event it is: _Narození: Anna Nováková_. */
  name: string
  date: DateSpan
}

/** The events in the order they happened, those of one date by name. */
export async function listEvents(database: Database): Promise<EventListItem[]> {
  const rows = await database
    .query(events)
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .select({
      id: events.id,
      name: events.name,
      typeName: eventTypes.name,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
    })
    .all()
  const owners = await listOwnersOfUnnamedEvents(database)

  return rows
    .map((row) => ({
      id: row.id,
      name:
        row.name ??
        [row.typeName, owners.get(row.id)?.join(", ")]
          .filter(Boolean)
          .join(": "),
      date: fromSpanColumns(row),
    }))
    .toSorted(
      (first, second) =>
        compareDateSpans(first.date, second.date) ||
        first.name.localeCompare(second.name, "cs")
    )
}

/** The names of the persons whose event it is, by the id of the event. */
async function listOwnersOfUnnamedEvents(
  database: Database
): Promise<Map<string, string[]>> {
  const rows = await database
    .query(personEvents)
    .join(events, eq(personEvents.event_id, events.id))
    .join(persons, eq(personEvents.person_id, persons.id))
    .where(and(eq(personEvents.role, "own"), isNull(events.name)))
    .select({
      eventId: personEvents.event_id,
      personId: persons.id,
      firstName: persons.first_name,
      lastName: persons.last_name,
    })
    .orderBy(persons.last_name)
    .orderBy(persons.first_name)
    .all()
  const roles = await findPersonRoles(
    database,
    rows.map(({ personId }) => personId)
  )

  const owners = new Map<string, string[]>()
  for (const { eventId, firstName, lastName, personId } of rows) {
    const name = writePersonName(firstName, lastName, roles.get(personId))
    owners.set(eventId, [...(owners.get(eventId) ?? []), name])
  }
  return owners
}

/** The date, the key of the type and the last change by the event's id; an id that names no event is not in it. */
export async function findEvents(
  database: Database,
  ids: string[]
): Promise<
  Map<string, { date: DateSpan; key: EventTypeKey | null; updatedAt: string }>
> {
  if (ids.length === 0) return new Map()
  const rows = await database
    .query(events)
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(inList(events.id, ids))
    .select({
      id: events.id,
      key: eventTypes.key,
      updatedAt: events.updated_at,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
    })
    .all()
  return new Map(
    rows.map(({ id, key, updatedAt, ...row }) => [
      id,
      { date: fromSpanColumns(row), key, updatedAt },
    ])
  )
}