import { type Handle, type RemixNode } from "remix/component"
import { type Database } from "remix/data-table"

import { findEventList } from "../../data/event-list.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import {
  findPersonProfile,
  type PersonProfile,
} from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { type AppContext } from "../../router.ts"
import { FORM_BESIDE_ID } from "../../ui/form-beside/component.tsx"
import { type EventEntry, readEventEntry } from "../events/event-entry.ts"
import { EventsPage } from "../events/events-page.tsx"
import { findNeighbourIds } from "../events/find-neighbour-ids.ts"
import {
  type EventsView,
  hrefToArchiveEvent,
  hrefToEvents,
  readEventsView,
  readShownEventId,
  type ShownEvents,
  toEventsOriginParams,
  toEventsParams,
} from "../events/events-view.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import {
  describeMissingRecord,
  renderMissingRecord,
} from "../missing-record.tsx"
import { toOriginParams } from "./dialog-origin.ts"
import {
  ADD_EVENT_LINK_ID,
  CLEAR_FILTER_LINK_ID,
  toDateActionId,
  toEventLinkId,
} from "./event-link-id.ts"
import { PersonPage } from "./person-page.tsx"
import { findNextEventLinkId } from "./person-timeline.tsx"
import {
  DEFAULT_VIEW,
  hrefToEvent,
  hrefToPerson,
  readPersonsView,
  toSearchParams,
} from "./persons-view.ts"

/**
 * What the address of a dialog about an event says of the page it lies over: that of one person, or of all
 * events. Each has addresses of its own for the same dialogs.
 */
export type EventOriginAddress =
  | { kind: "person"; personId: string; view: PersonListView }
  | ArchiveOriginAddress

export type ArchiveOriginAddress = {
  /** The event that has led to a dialog about a person, and gets the focus after it. */
  eventId?: string
  kind: "events"
  view: EventsView
}

/** The page a dialog about an event lies over. */
export type EventOrigin = PersonEventOrigin | ArchiveEventOrigin

type PersonEventOrigin = Extract<EventOriginAddress, { kind: "person" }> & {
  profile: PersonProfile
}

/** A dialog about a person lies over that page too, when an event has led to it. */
export type ArchiveEventOrigin = ArchiveOriginAddress & {
  /** The form of a new event, when it is open beside them. */
  entry?: EventEntry
  events: ShownEvents
}

export const readPersonAddress = (
  personId: string,
  url: URL
): EventOriginAddress => ({
  kind: "person",
  personId,
  view: readPersonsView(url),
})

export const readEventsAddress = (url: URL): ArchiveOriginAddress => ({
  eventId: readShownEventId(url),
  kind: "events",
  view: readEventsView(url),
})

/** Reads the page the address names; `undefined` when it is of a person who is gone. */
export async function readEventOrigin(
  database: Database,
  address: EventOriginAddress
): Promise<EventOrigin | undefined> {
  if (address.kind === "events") return readArchiveOrigin(database, address)
  const profile = await findPersonProfile(database, address.personId)
  return profile === null ? undefined : { ...address, profile }
}

export async function readArchiveOrigin(
  database: Database,
  { view, ...address }: ArchiveOriginAddress
): Promise<ArchiveEventOrigin> {
  const events = await findEventList(database, view)
  // A page that is not there any more is the last one.
  return {
    ...address,
    entry: await readEventEntry(database, events.view),
    events,
    view: events.view,
  }
}

/**
 * Answers a dialog that cannot be drawn: over the page of a person who is gone, or, when the page is there,
 * about an event that is.
 */
export function renderMissingEvent(
  context: Pick<AppContext, "render">,
  address: EventOriginAddress,
  eventId: string,
  origin: EventOrigin | undefined
) {
  if (address.kind === "person" && origin === undefined) {
    const { personId: id } = address
    return renderMissingRecord(context, { id, kind: "person" })
  }
  const answer = keepOpenEntry(address, "event", eventId)
  if (answer !== undefined) return answer
  const label =
    address.kind === "person" ? "Zpět na stránku osoby" : "Zpět na události"
  const back = { href: hrefToEventOrigin(address), label }
  return renderMissingRecord(context, { back, id: eventId, kind: "event" })
}

/**
 * Leads back to the form of a new event when it is open under a dialog that cannot be drawn: a page without it
 * would lose what is typed there (log 0033). `undefined` when it is not.
 */
export const keepOpenEntry = (
  address: EventOriginAddress,
  kind: "event" | "person",
  id: string
): Response | undefined =>
  address.kind === "events" && address.view.entry !== undefined
    ? redirectWithMessage(
        hrefToEventOrigin(address),
        describeMissingRecord(kind, id)
      )
    : undefined

/** Where every dialog about an event over that page leads back to. */
export const hrefToEventOrigin = (origin: EventOriginAddress): string =>
  origin.kind === "events"
    ? hrefToEvents(origin.view)
    : hrefToPerson(origin.personId, origin.view)

/** The form of the event over that page, which is also sent there. */
export const hrefToEventForm = (
  origin: EventOriginAddress,
  eventId: string
): string =>
  origin.kind === "events"
    ? hrefToArchiveEvent(eventId, origin.view)
    : hrefToEvent(eventId, origin.personId, origin.view)

/** The question before the event is deleted, over that page. */
export const hrefToEventQuestion = (
  origin: EventOriginAddress,
  eventId: string
): string =>
  origin.kind === "events"
    ? routes.events.askToDeleteEvent.href(
        { eventId },
        { searchParams: toEventsOriginParams(origin.view) }
      )
    : routes.persons.askToDeleteEvent.href(
        { eventId, personId: origin.personId },
        { searchParams: toSearchParams(origin.view) }
      )

/** What brings a deleted event back, and then leads to that page. */
export const hrefToEventRestoration = (
  origin: EventOriginAddress,
  changeId: string
): string =>
  origin.kind === "events"
    ? routes.events.restoreEvent.href(
        { changeId },
        { searchParams: toEventsOriginParams(origin.view) }
      )
    : routes.persons.restoreEvent.href(
        { changeId, personId: origin.personId },
        { searchParams: toSearchParams(origin.view) }
      )

/** What the address of a dialog about a person carries, so that it leads back to that page. */
export const toEventOriginParams = (
  origin: EventOriginAddress
): Record<string, string> =>
  origin.kind === "events"
    ? {
        ...toOriginParams(origin.view.entry ? "events-form" : "events"),
        ...toEventsParams(origin.view, origin.eventId),
      }
    : toSearchParams(origin.view)

/** The list of persons that a link to one of them leads back to. */
export const getPersonsView = (
  origin:
    | ArchiveOriginAddress
    | {
        kind: "list" | "person" | "relationships" | "tree"
        view: PersonListView
      }
): PersonListView => (origin.kind === "events" ? DEFAULT_VIEW : origin.view)

/**
 * What gets the focus once the event is gone from that page: the one after it, or the one before the last
 * (15n, 15z), and when it was the only one the way out of the filter or to the first event. The one after the
 * last of a page comes to it from the next one, unless the event has gone to an earlier page, and then the
 * one before it is still there.
 */
export function findNeighbourLinkId(
  origin: EventOrigin,
  eventId: string
): string | string[] | undefined {
  if (origin.kind === "person") {
    return findNextEventLinkId(origin.profile.events, eventId)
  }
  const { isDateMissing, layout } = origin.view
  const isAtDates = isDateMissing && layout === "timeline"
  return [
    ...findNeighbourIds(origin.events, eventId).map(
      isAtDates ? toDateActionId : toEventLinkId
    ),
    CLEAR_FILTER_LINK_ID,
    origin.view.entry === undefined ? ADD_EVENT_LINK_ID : FORM_BESIDE_ID,
  ]
}

type Props = {
  /** A `Dialog` over the page. */
  dialog: RemixNode
  origin: EventOrigin
  /** The name of the dialog, which is the page then. */
  title: string
}

/** The page a dialog about an event was opened from, with the dialog over it. */
export function EventOriginPage(handle: Handle<Props>) {
  return () => {
    const { dialog, origin, title } = handle.props
    return origin.kind === "events" ? (
      <EventsPage
        dialog={dialog}
        entry={origin.entry}
        events={origin.events}
        title={title}
      />
    ) : (
      <PersonPage
        dialog={dialog}
        profile={origin.profile}
        title={title}
        view={origin.view}
      />
    )
  }
}