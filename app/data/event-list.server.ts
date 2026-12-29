import { type Database, eq, inList } from "remix/data-table"

import { cutListPage } from "../utils/list-page.ts"
import { compareDateSpans } from "../utils/partial-date.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { findYearRange } from "../utils/year-range.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { type EventRole, type EventTypeKey } from "./event-columns.ts"
import { type EventPerson } from "./person-events.server.ts"
import { compareNames } from "./person-order.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

/** What of the events of the archive is shown. */
export type EventListView = {
  /** From 1. One past the end shows the last. */
  page: number
}

type DatedEvent = {
  id: string
  /** Its own name; the type and the owners stand in for a missing one. */
  name: string | null
  type: { key: EventTypeKey | null; name: string }
  date: DateSpan
  /** Somebody has said that nobody knows the date, and that it is not looked for (15r). */
  isLeftUndated: boolean
  place: string | null
  description: string | null
  note: string | null
}

type EventPeople = {
  /** Those whose event it is. */
  owners: EventPerson[]
  /** Those it is only related to. */
  related: EventPerson[]
  /** Those nobody has placed, linked before the roles (log 0008). */
  unplaced: EventPerson[]
}

export type ListedEvent = DatedEvent & EventPeople

export type EventList = {
  /** What was asked for, with the page that is shown. */
  view: EventListView
  /** The events of the page. */
  rows: ListedEvent[]
  pageCount: number
  eventCount: number
  /** In the whole archive. Without one no event can be written. */
  personCount: number
  /** The events right before and right after those of the page, `null` at the ends. */
  previousId: string | null
  nextId: string | null
  /** The first and the last year of the events, `null` when none has a year. */
  years: DateSpan | null
}

export const EVENTS_ON_PAGE = 50

/**
 * Reads one page of the events of the archive in the order they happened. The persons are read only for the
 * events of the page.
 */
export async function findEventList(
  database: Database,
  view: EventListView
): Promise<EventList> {
  const everything = await listEvents(database)
  const shown = cutListPage(everything, view.page, EVENTS_ON_PAGE)
  const people = await findEventPeople(
    database,
    shown.rows.map(({ id }) => id)
  )
  const start = (shown.page - 1) * EVENTS_ON_PAGE
  return {
    view: { ...view, page: shown.page },
    rows: shown.rows.map((event) => ({ ...event, ...people(event.id) })),
    pageCount: shown.pageCount,
    eventCount: everything.length,
    personCount: await database.query(persons).count(),
    previousId: start === 0 ? null : everything[start - 1]!.id,
    nextId: everything[start + EVENTS_ON_PAGE]?.id ?? null,
    years: findYearRange(everything.map(({ date }) => date)),
  }
}

/** On which page of how many the event is, `null` when it is not in the archive. */
export async function findEventPage(
  database: Database,
  eventId: string
): Promise<{ page: number; pageCount: number } | null> {
  const everything = await listEvents(database)
  const index = everything.findIndex(({ id }) => id === eventId)
  if (index === -1) return null
  return {
    page: Math.floor(index / EVENTS_ON_PAGE) + 1,
    pageCount: Math.ceil(everything.length / EVENTS_ON_PAGE),
  }
}

/**
 * All the events in the order they happened. It depends on how much of a date is known, which SQLite cannot
 * sort by (log 0010).
 */
async function listEvents(database: Database): Promise<DatedEvent[]> {
  const rows = await database
    .query(events)
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .select({
      id: events.id,
      name: events.name,
      typeKey: eventTypes.key,
      typeName: eventTypes.name,
      description: events.description,
      note: events.note,
      place: events.place,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
      isLeftUndated: events.is_left_undated,
    })
    .all()
  return rows
    .map((row): DatedEvent => ({
      id: row.id,
      name: row.name,
      type: { key: row.typeKey, name: row.typeName },
      date: fromSpanColumns(row),
      isLeftUndated: row.isLeftUndated,
      place: row.place,
      description: row.description,
      note: row.note,
    }))
    .toSorted(compareEvents)
}

/** Reads who is linked to the events, by the last name, as the form and the messages name them. */
async function findEventPeople(
  database: Database,
  eventIds: string[]
): Promise<(eventId: string) => EventPeople> {
  const rows =
    eventIds.length === 0
      ? []
      : await database
          .query(personEvents)
          .join(persons, eq(personEvents.person_id, persons.id))
          .where(inList(personEvents.event_id, eventIds))
          .select({
            eventId: personEvents.event_id,
            eventRole: personEvents.role,
            id: persons.id,
            first_name: persons.first_name,
            last_name: persons.last_name,
          })
          .orderBy(persons.id)
          .all()
  const roles = await findPersonRoles(database, [
    ...new Set(rows.map(({ id }) => id)),
  ])
  const links = Map.groupBy(
    rows.toSorted(compareNames),
    ({ eventId }) => eventId
  )
  return (eventId) => {
    const pick = (role: EventRole | null): EventPerson[] =>
      (links.get(eventId) ?? [])
        .filter(({ eventRole }) => eventRole === role)
        .map(({ first_name, id, last_name }) => ({
          id,
          first_name,
          last_name,
          role: roles.get(id) ?? null,
        }))
    return {
      owners: pick("own"),
      related: pick("related"),
      unplaced: pick(null),
    }
  }
}

const { compare: compareTexts } = new Intl.Collator("cs")

/**
 * By the date; on the same one a birth before and a death after the rest, and then by the name. The id
 * decides what is left, so that no event is on two pages or on none.
 */
function compareEvents(first: DatedEvent, second: DatedEvent): number {
  return (
    compareDateSpans(first.date, second.date) ||
    rankInLife(first) - rankInLife(second) ||
    compareTexts(
      first.name ?? first.type.name,
      second.name ?? second.type.name
    ) ||
    (first.id < second.id ? -1 : 1)
  )
}

function rankInLife({ type }: DatedEvent): number {
  return type.key === "birth" ? 0 : type.key === "death" ? 2 : 1
}