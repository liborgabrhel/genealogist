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

/**
 * Says on which page of all events the event is, when it is not the one that is shown, and leads there
 * (15z). Without it the event would look deleted.
 */
export async function describeEventPage(
  database: Database,
  event: { id: string; summary: EventSummary },
  view: EventListView,
  verb: "Je" | "Teď je"
): Promise<MessageNote[]> {
  const found = await findEventPage(database, event.id)
  if (found === null) return []
  const { page, pageCount } = found
  if (page === Math.min(view.page, pageCount)) return []
  return [
    {
      text: `${verb} na straně ${writeNumber(page)} z ${writeNumber(pageCount)}.`,
      link: {
        label: "Ukázat událost",
        path: hrefToEvents({ ...view, page }, event.id),
        spokenLabel: tellEvent("Ukázat událost:", event.summary),
      },
    },
  ]
}