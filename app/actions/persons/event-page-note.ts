import { type Database } from "remix/data-table"

import { NO_FILTER } from "../../data/event-filter.ts"
import {
  type EventListView,
  findEventPlace,
} from "../../data/event-list.server.ts"
import { type EventSummary } from "../../data/event-summary.server.ts"
import { type MessageNote } from "../../utils/message.ts"
import { writeNumber } from "../../utils/public/count-text.ts"
import { hrefToEvents } from "../events/events-view.ts"
import { tellEvent } from "./event-title.ts"

type Verb = "Je" | "Teď je"

/**
 * Says on which page of the events the event is, or that the filter leaves it out, when it is not on the one
 * that is shown, and leads there (15z). Without it the event would look deleted. Whoever has filled in one
 * of the missing dates knows that the filter leaves it out then.
 */
export async function describeEventPage(
  database: Database,
  event: { id: string; summary: EventSummary },
  view: EventListView,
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

export function writeFilteredEvent(
  eventId: string,
  summary: Parameters<typeof tellEvent>[1],
  clearedView: EventListView,
  verb: Verb
): MessageNote {
  const label = "Zrušit filtr a ukázat událost"
  return {
    text:
      verb === "Je"
        ? "Událost neodpovídá filtru."
        : "Událost už neodpovídá filtru.",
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
  view: EventListView,
  verb: Verb
): MessageNote {
  return {
    text: `${verb} na straně ${writeNumber(page)} z ${writeNumber(pageCount)}.`,
    link: {
      label: "Ukázat událost",
      path: hrefToEvents({ ...view, page }, eventId),
      spokenLabel: tellEvent("Ukázat událost:", summary),
    },
  }
}