import { NO_FILTER } from "../../data/event-filter.ts"
import {
  type EventList,
  type EventListView,
} from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import { readPageNumber } from "../../utils/list-page.ts"
import { isOpenedFrom, toOriginParams } from "../persons/dialog-origin.ts"
import {
  readEventPreset,
  toEventPresetParams,
} from "../persons/event-preset.ts"

/** What the page shows of the events, and whether the form of a new one is open beside them (15w). */
export type EventsView = EventListView & {
  /** The open form. `after` is the id of the event it has saved last, whose type and place it keeps. */
  entry?: { after?: string }
}

/** The events the page shows. */
export type ShownEvents = EventList<EventsView>

/** The page as it is opened: every event along the timeline. */
export const DEFAULT_EVENTS_VIEW: EventsView = {
  ...NO_FILTER,
  layout: "timeline",
  sort: "date",
  isDescending: false,
  page: 1,
}

/** Reads from the address what of the events is shown. What makes no sense there is the default. */
export function readEventsView(url: URL): EventsView {
  const { searchParams } = url
  const isList = searchParams.get("layout") === "list"
  const sort = searchParams.get("sort")
  return {
    typeId: searchParams.get("eventType") || null,
    ...readYears(url),
    isDateMissing: searchParams.get("dates") === "missing",
    layout: isList ? "list" : "timeline",
    // The timeline has one order.
    sort: isList && (sort === "type" || sort === "place") ? sort : "date",
    isDescending: isList && searchParams.get("order") === "descending",
    page: readPageNumber(searchParams),
    ...(isEntryOpen(url) && { entry: { after: readEventPreset(url).after } }),
  }
}

/** On the page itself its path says so, and a dialog that lies over it says it in `from`. */
const isEntryOpen = (url: URL): boolean =>
  url.pathname === routes.events.addEvent.href() ||
  isOpenedFrom(url, "events-form")

/** The two years of a range as they were written, when one of them cannot be read. */
export type UnreadYears = { fromYear: string; toYear: string }

export function readUnreadYears({
  searchParams,
}: URL): UnreadYears | undefined {
  const fromYear = searchParams.get("fromYear")?.trim() ?? ""
  const toYear = searchParams.get("toYear")?.trim() ?? ""
  const isRead = [fromYear, toYear].every((year) => year === "" || isYear(year))
  return isRead ? undefined : { fromYear, toYear }
}

export const isYear = (text: string): boolean => /^[1-9]\d{3}$/.test(text)

/** A range with a year that cannot be read is none, and one written from its end is turned round (15s). */
function readYears(url: URL): Pick<EventListView, "fromYear" | "toYear"> {
  if (readUnreadYears(url) !== undefined)
    return { fromYear: null, toYear: null }
  const read = (name: string) => Number(url.searchParams.get(name)) || null
  const fromYear = read("fromYear")
  const toYear = read("toYear")
  return fromYear !== null && toYear !== null && fromYear > toYear
    ? { fromYear: toYear, toYear: fromYear }
    : { fromYear, toYear }
}

/**
 * The same address without its empty parameters, which the form of the filter sends when no script takes
 * them out; `undefined` when it has none.
 */
export function dropEmptyParams(url: URL): string | undefined {
  const params = [...url.searchParams]
  const filled = params.filter(([, value]) => value.trim() !== "")
  if (filled.length === params.length) return undefined
  const search = new URLSearchParams(filled).toString()
  return search === "" ? url.pathname : `${url.pathname}?${search}`
}

const SHOWN_EVENT = "event"

/**
 * The view as the parameters of an address, without what is the default.
 *
 * @param eventId The event of that page that gets the focus (15z).
 */
export function toEventsParams(
  view: EventsView,
  eventId?: string
): Record<string, string> {
  const { fromYear, isDateMissing, isDescending, layout } = view
  const { page, sort, toYear, typeId } = view
  return {
    ...(typeId !== null && { eventType: typeId }),
    ...(fromYear !== null && { fromYear: String(fromYear) }),
    ...(toYear !== null && { toYear: String(toYear) }),
    ...(isDateMissing && { dates: "missing" }),
    ...(layout !== "timeline" && { layout }),
    ...(sort !== "date" && { sort }),
    ...(isDescending && { order: "descending" }),
    ...(page !== 1 && { page: String(page) }),
    ...(eventId !== undefined && { [SHOWN_EVENT]: eventId }),
    ...toEventPresetParams({ after: view.entry?.after }),
  }
}

/**
 * The same for the address of a dialog over the page, or of what is done from it, so that the way back leads
 * to the same events, and to the form that is open beside them.
 */
export const toEventsOriginParams = (
  view: EventsView
): Record<string, string> => ({
  ...(view.entry !== undefined && toOriginParams("events-form")),
  ...toEventsParams(view),
})

/** The address of the events as the view has them, and of one of them. */
export const hrefToEvents = (view: EventsView, eventId?: string): string =>
  hrefToPage(view, toEventsParams(view, eventId))

/** The path of the page says whether the form of a new event is open. */
const hrefToPage = (
  { entry }: EventsView,
  searchParams: Record<string, string>
): string =>
  (entry === undefined ? routes.events.index : routes.events.addEvent).href(
    null,
    { searchParams }
  )

/** The address of the same events with the form of a new one, empty, or with it closed. */
export const hrefToOpenedEntry = (view: EventsView): string =>
  hrefToEvents({ ...view, entry: {} })

export const hrefToClosedEntry = (view: EventsView): string =>
  hrefToEvents({ ...view, entry: undefined })

/** The address of the events with a part of the view changed, on its first page unless that is it. */
export const hrefToChangedEvents = (
  view: EventsView,
  change: Partial<EventListView>
): string => hrefToEvents({ ...view, page: 1, ...change })

/** Which event the address leads to, when it leads to one. */
export const readShownEventId = ({ searchParams }: URL): string | undefined =>
  searchParams.get(SHOWN_EVENT) ?? undefined

const FOCUS = "focus"

/**
 * The address of the events where the focus goes to what can be done about the date of the event, and not to
 * its form (15r). Without an event it goes to the way out of a filter that finds none.
 */
export const hrefToEventDate = (
  view: EventsView,
  eventId: string | undefined
): string =>
  hrefToPage(view, { ...toEventsParams(view, eventId), [FOCUS]: "date" })

/** Whether the address leads to the date of its event: to that of a card, or to the field of the form. */
export const isAtDate = ({ searchParams }: URL): boolean =>
  searchParams.get(FOCUS) === "date"

/** The address of the form of an event, opened to fill in the date. */
export const hrefToDateField = (eventId: string, view: EventsView): string =>
  routes.events.editEvent.href(
    { eventId },
    { searchParams: { ...toEventsOriginParams(view), [FOCUS]: "date" } }
  )

/** The address of the form of an event over those events. */
export function hrefToArchiveEvent(eventId: string, view: EventsView): string {
  return routes.events.editEvent.href(
    { eventId },
    { searchParams: toEventsOriginParams(view) }
  )
}