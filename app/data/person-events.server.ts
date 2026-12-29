import { and, type Database, eq, inList, ne } from "remix/data-table"

import { compareDateSpans } from "../utils/partial-date.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { type EventRole, type EventTypeKey } from "./event-columns.ts"
import { compareFirstNames } from "./person-order.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import {
  events,
  eventTypes,
  personEvents,
  type PersonRow,
  persons,
} from "./tables.ts"

/** Somebody else an event is linked to. */
export type EventPerson = Pick<PersonRow, "id" | "first_name" | "last_name"> & {
  /** What stands for a first name nobody knows (12p). */
  role: string | null
}

export type PersonEvent = {
  id: string
  /** Its own name; the type and the owners stand in for a missing one (15a). */
  name: string | null
  type: { key: EventTypeKey | null; name: string }
  date: DateSpan
  /** Somebody has said that nobody knows the date, and that it is not looked for (15r). */
  isLeftUndated: boolean
  place: string | null
  description: string | null
  note: string | null
  /** Whose it is. NULL is a link older than the roles (log 0008). */
  role: EventRole | null
  /** The others whose own it is. */
  owners: EventPerson[]
  /**
   * The others it is linked to, where nobody has said whose it is: those not placed either, when the
   * person is not placed, and all of them when the event is only related to the person and nobody's own.
   */
  linked: EventPerson[]
}

/**
 * Reads the events on the timeline of a person: their own, the related ones, and those nobody has said
 * whose they are. In the order they happened, a birth before and a death after what has the same date.
 */
export async function findPersonEvents(
  database: Database,
  personId: string
): Promise<PersonEvent[]> {
  const rows = await database
    .query(personEvents)
    .join(events, eq(personEvents.event_id, events.id))
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(eq(personEvents.person_id, personId))
    .select({
      id: events.id,
      name: events.name,
      typeKey: eventTypes.key,
      typeName: eventTypes.name,
      description: events.description,
      note: events.note,
      place: events.place,
      role: personEvents.role,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
      isLeftUndated: events.is_left_undated,
    })
    .all()
  const others = await findOthers(
    database,
    personId,
    rows.map(({ id }) => id)
  )

  return rows
    .map((row) => {
      const links = others.get(row.id) ?? []
      const owners = pickOthers(links, "own")
      return {
        id: row.id,
        name: row.name,
        type: { key: row.typeKey, name: row.typeName },
        date: fromSpanColumns(row),
        isLeftUndated: row.isLeftUndated,
        place: row.place,
        description: row.description,
        note: row.note,
        role: row.role,
        owners,
        linked:
          row.role === null
            ? pickOthers(links, null)
            : row.role === "related" && owners.length === 0
              ? links.map(({ person }) => person)
              : [],
      }
    })
    .toSorted(
      (first, second) =>
        compareDateSpans(first.date, second.date) ||
        rankInLife(first) - rankInLife(second) ||
        (first.name ?? first.type.name).localeCompare(
          second.name ?? second.type.name,
          "cs"
        )
    )
}

type OtherLink = { person: EventPerson; role: EventRole | null }

/** Who else is linked to each of the events, by its id. */
async function findOthers(
  database: Database,
  personId: string,
  eventIds: string[]
): Promise<Map<string, OtherLink[]>> {
  if (eventIds.length === 0) return new Map()
  const rows = await database
    .query(personEvents)
    .join(persons, eq(personEvents.person_id, persons.id))
    .where(
      and(
        inList(personEvents.event_id, eventIds),
        ne(personEvents.person_id, personId)
      )
    )
    .select({
      eventId: personEvents.event_id,
      eventRole: personEvents.role,
      id: persons.id,
      first_name: persons.first_name,
      last_name: persons.last_name,
    })
    .all()
  const roles = await findPersonRoles(
    database,
    rows.map(({ id }) => id)
  )
  const links = new Map<string, OtherLink[]>()
  for (const { eventId, eventRole, ...person } of rows.toSorted(
    compareFirstNames
  )) {
    const link = {
      person: { ...person, role: roles.get(person.id) ?? null },
      role: eventRole,
    }
    links.set(eventId, [...(links.get(eventId) ?? []), link])
  }
  return links
}

function pickOthers(links: OtherLink[], role: EventRole | null): EventPerson[] {
  return links.filter((link) => link.role === role).map(({ person }) => person)
}

function rankInLife({ role, type }: PersonEvent): number {
  if (role !== "own") return 1
  return type.key === "birth" ? 0 : type.key === "death" ? 2 : 1
}