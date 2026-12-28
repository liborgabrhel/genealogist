import { type Database, eq } from "remix/data-table"

import { type DateSpan } from "../utils/public/date-text.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { type EventRole, type EventTypeKey } from "./event-columns.ts"
import { compareNames } from "./person-order.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type EventRecord = {
  id: string
  name: string | null
  type: { key: EventTypeKey | null; name: string }
  date: DateSpan
  place: string | null
  /** Only an older event has one. */
  description: string | null
  note: string | null
  /** Those whose event it is, by name, as the other two. */
  ownerIds: string[]
  /** Those it is only related to. */
  relatedIds: string[]
  /** Those nobody has said it of either: a link from before the roles (log 0008). */
  unplacedIds: string[]
  /** When the event itself was last changed, which the links to it do not tell. */
  updatedAt: string
}

/** The whole event, as the form that corrects it needs it; `undefined` when there is none with the id. */
export async function findEvent(
  database: Database,
  id: string
): Promise<EventRecord | undefined> {
  const [row] = await database
    .query(events)
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(eq(events.id, id))
    .select({
      id: events.id,
      name: events.name,
      typeKey: eventTypes.key,
      typeName: eventTypes.name,
      place: events.place,
      description: events.description,
      note: events.note,
      updatedAt: events.updated_at,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
    })
    .all()
  if (row === undefined) return undefined

  const links = await database
    .query(personEvents)
    .join(persons, eq(personEvents.person_id, persons.id))
    .where(eq(personEvents.event_id, id))
    .select({
      first_name: persons.first_name,
      id: persons.id,
      last_name: persons.last_name,
      role: personEvents.role,
    })
    .orderBy(persons.id)
    .all()
  links.sort(compareNames)
  const pick = (role: EventRole | null) =>
    links.filter((link) => link.role === role).map((link) => link.id)
  return {
    id: row.id,
    name: row.name,
    type: { key: row.typeKey, name: row.typeName },
    date: fromSpanColumns(row),
    place: row.place,
    description: row.description,
    note: row.note,
    ownerIds: pick("own"),
    relatedIds: pick("related"),
    unplacedIds: pick(null),
    updatedAt: row.updatedAt,
  }
}