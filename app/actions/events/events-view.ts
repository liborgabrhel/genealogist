import { type EventListView } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import { readPageNumber } from "../../utils/list-page.ts"

/** Reads from the address what of the events is shown. What makes no sense there is the default. */
export function readEventsView({ searchParams }: URL): EventListView {
  return { page: readPageNumber(searchParams) }
}

const SHOWN_EVENT = "event"

/**
 * The view as the parameters of an address, without what is the default. The dialogs over the page carry
 * them too, so that the way back leads to the same events.
 *
 * @param eventId The event of that page that gets the focus (15z).
 */
export function toEventsParams(
  { page }: EventListView,
  eventId?: string
): Record<string, string> {
  return {
    ...(page !== 1 && { page: String(page) }),
    ...(eventId !== undefined && { [SHOWN_EVENT]: eventId }),
  }
}

/** The address of the events as the view has them, and of one of them. */
export function hrefToEvents(view: EventListView, eventId?: string): string {
  return routes.events.index.href(null, {
    searchParams: toEventsParams(view, eventId),
  })
}

/** Which event the address leads to, when it leads to one. */
export const readShownEventId = ({ searchParams }: URL): string | undefined =>
  searchParams.get(SHOWN_EVENT) ?? undefined

/** The address of the form of an event over those events. */
export function hrefToArchiveEvent(
  eventId: string,
  view: EventListView
): string {
  return routes.events.editEvent.href(
    { eventId },
    { searchParams: toEventsParams(view) }
  )
}