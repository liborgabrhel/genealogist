import { type Database } from "remix/data-table"

import {
  type EventListView,
  findEventPage,
} from "../../data/event-list.server.ts"
import { type EventSummary } from "../../data/event-summary.server.ts"
import { type MessageNote } from "../../utils/message.ts"
import { writeNumber } from "../../utils/public/count-text.ts"
import { hrefToEvents } from "../events/events-view.ts"
import { tellEvent } from "./event-title.ts"

type Verb = "Je" | "Teď je"

/**
 * Says on which page of all events the event is, when it is not the one that is shown, and leads there
 * (15z). Without it the event would look deleted.
 */
export async function describeEventPage(
  database: Database,
  event: { id: string; summary: EventSummary },
  view: EventListView,
  verb: Verb
): Promise<MessageNote[]> {
  const found = await findEventPage(database, event.id)
  if (found === null) return []
  if (found.page === Math.min(view.page, found.pageCount)) return []
  return [writeEventPage(event.id, event.summary, found, view, verb)]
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