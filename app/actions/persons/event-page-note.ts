import { type Database } from "remix/data-table"

import { NO_FILTER } from "../../data/event-filter.ts"
import { findEventPlace } from "../../data/event-list.server.ts"
import { type EventSummary } from "../../data/event-summary.server.ts"
import { type MessageNote } from "../../utils/message.ts"
import { writeNumber } from "../../utils/public/count-text.ts"
import { type EventsView, hrefToEvents } from "../events/events-view.ts"
import { tellEvent } from "./event-title.ts"

type Verb = "Je" | "Teď je" | "Událost je"

/**
 * Says on which page of the events the event is, or that the filter leaves it out, when it is not on the one
 * that is shown, and leads there (15z). Without it the event would look deleted. Whoever has filled in one
 * of the missing dates knows that the filter leaves it out then.
 */
export async function describeEventPage(
  database: Database,
  event: { id: string; summary: EventSummary },
  view: EventsView,
  verb: Verb
): Promise<MessageNote[]> {
  const { id, summary } = event
  const place = await findEventPlace(database, id, view)
  if (place.kind === "gone") return []
  if (place.kind === "shown") {
    return place.page === Math.min(view.page, place.pageCount)
      ? []
      : [writeEventPage(id, summary, place, view, verb)]
  }
  if (view.isDateMissing && verb === "Teď je") {
    const wider = { ...view, isDateMissing: false }
    const { kind } = await findEventPlace(database, id, wider)
    if (kind === "shown") return []
  }
  const cleared = { ...view, ...NO_FILTER }
  const found = await findEventPlace(database, id, cleared)
  if (found.kind !== "shown") return []
  return [
    writeFilteredEvent(id, summary, { ...cleared, page: found.page }, verb),
  ]
}

/**
 * Says of the event the form beside the others has saved last where it is, also when it is on the page that is
 * shown, and leads to it (15w).
 */
export async function describeEntryPage(
  database: Database,
  event: { id: string; summary: EventSummary },
  view: EventsView
): Promise<MessageNote[]> {
  const notes = await describeEventPage(database, event, view, "Událost je")
  if (notes.length > 0) return notes
  return [
    {
      text: "Událost je na téhle straně.",
      link: writeShowLink(event.id, event.summary, view),
    },
  ]
}

export function writeFilteredEvent(
  eventId: string,
  summary: Parameters<typeof tellEvent>[1],
  clearedView: EventsView,
  verb: Verb
): MessageNote {
  const label = "Zrušit filtr a ukázat událost"
  return {
    text:
      verb === "Teď je"
        ? "Událost už neodpovídá filtru."
        : "Událost neodpovídá filtru.",
    link: {
      label,
      path: hrefToEvents(clearedView, eventId),
      spokenLabel: tellEvent(`${label}:`, summary),
    },
  }
}

export function writeEventPage(
  eventId: string,
  summary: Parameters<typeof tellEvent>[1],
  { page, pageCount }: { page: number; pageCount: number },
  view: EventsView,
  verb: Verb
): MessageNote {
  return {
    text: `${verb} na straně ${writeNumber(page)} z ${writeNumber(pageCount)}.`,
    link: writeShowLink(eventId, summary, { ...view, page }),
  }
}

const writeShowLink = (
  eventId: string,
  summary: Parameters<typeof tellEvent>[1],
  view: EventsView
) => ({
  label: "Ukázat událost",
  path: hrefToEvents(view, eventId),
  spokenLabel: tellEvent("Ukázat událost:", summary),
})