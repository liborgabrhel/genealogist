import { type Database, eq, inList } from "remix/data-table"

import { cutListPage } from "../utils/list-page.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { findYearRange } from "../utils/year-range.ts"
import {
  type ArchiveEvent,
  listArchiveEvents,
} from "./archive-events.server.ts"
import { type EventRole } from "./event-columns.ts"
import {
  countChoices,
  type EventCounts,
  type EventFilter,
  matchesFilter,
} from "./event-filter.ts"
import { type EventOrder, sortEvents } from "./event-order.ts"
import { listEventTypes } from "./event-types.server.ts"
import { type EventPerson } from "./person-events.server.ts"
import { compareNames } from "./person-order.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { personEvents, persons } from "./tables.ts"

/** What of the events of the archive is shown, and how. */
export type EventListView = EventFilter &
  EventOrder & {
    /** Along a timeline, which is always from the oldest, or one on a row (15v). */
    layout: "timeline" | "list"
    /** From 1. One past the end shows the last. */
    page: number
  }

type EventPeople = {
  /** Those whose event it is. */
  owners: EventPerson[]
  /** Those it is only related to. */
  related: EventPerson[]
  /** Those nobody has placed, linked before the roles (log 0008). */
  unplaced: EventPerson[]
}

export type ListedEvent = ArchiveEvent & EventPeople

/** @template View What a page adds to the view it asks for comes back with it. */
export type EventList<View extends EventListView = EventListView> = {
  /** What was asked for, with the page that is shown, and without a type the archive has not. */
  view: View
  /** The events of the page. */
  rows: ListedEvent[]
  pageCount: number
  /** What the filter has found, on all pages. */
  foundCount: number
  /** In the whole archive, as the persons are. Without a person no event can be written. */
  eventCount: number
  personCount: number
  choices: EventCounts
  /** The events right before and right after those of the page, `null` at the ends. */
  previousId: string | null
  nextId: string | null
  /** The first and the last year of all the events, `null` when none has a year. */
  years: DateSpan | null
}

export const EVENTS_ON_PAGE = 50

/** Reads one page of the events. The persons are read only for the events of the page. */
export async function findEventList<View extends EventListView>(
  database: Database,
  wantedView: View
): Promise<EventList<View>> {
  const { everything, found, types, view } = await findEvents(
    database,
    wantedView
  )
  const shown = cutListPage(found, view.page, EVENTS_ON_PAGE)
  const people = await findEventPeople(
    database,
    shown.rows.map(({ id }) => id)
  )
  const start = (shown.page - 1) * EVENTS_ON_PAGE
  return {
    view: { ...view, page: shown.page },
    rows: shown.rows.map((event) => ({ ...event, ...people(event.id) })),
    pageCount: shown.pageCount,
    foundCount: found.length,
    eventCount: everything.length,
    personCount: await database.query(persons).count(),
    choices: countChoices(everything, types, view),
    previousId: start === 0 ? null : found[start - 1]!.id,
    nextId: found[start + EVENTS_ON_PAGE]?.id ?? null,
    years: findYearRange(everything.map(({ date }) => date)),
  }
}

/** Where in a view an event is: `filtered` when the filter leaves it out, `gone` when the archive has it not. */
export type EventPlace =
  | { kind: "shown"; page: number; pageCount: number }
  | { kind: "filtered" }
  | { kind: "gone" }

export async function findEventPlace(
  database: Database,
  eventId: string,
  view: EventListView
): Promise<EventPlace> {
  const { everything, found } = await findEvents(database, view)
  const index = found.findIndex(({ id }) => id === eventId)
  if (index === -1) {
    const isThere = everything.some(({ id }) => id === eventId)
    return { kind: isThere ? "filtered" : "gone" }
  }
  return {
    kind: "shown",
    page: Math.floor(index / EVENTS_ON_PAGE) + 1,
    pageCount: Math.ceil(found.length / EVENTS_ON_PAGE),
  }
}

/** Finds the events of a view, on all its pages, in its order. */
async function findEvents<View extends EventListView>(
  database: Database,
  view: View
) {
  const everything = await listArchiveEvents(database)
  const types = await listEventTypes(database)
  const typeId = types.find(({ id }) => id === view.typeId)?.id ?? null
  const filter = { ...view, typeId }
  return {
    everything,
    found: sortEvents(
      everything.filter((event) => matchesFilter(event, filter)),
      view
    ),
    types,
    view: filter,
  }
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