import { type Database } from "remix/data-table"

import { isDateUnknown } from "../utils/partial-date.ts"
import { runTransaction } from "./database.server.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { type EventSummary, findEventSummary } from "./event-summary.server.ts"
import { events } from "./tables.ts"

/** `dated` when somebody has filled the date in since the page was drawn. */
export type UndatedOutcome =
  | { kind: "answered"; event: EventSummary }
  | { kind: "dated" }
  | { kind: "missing" }

/**
 * Remembers that nobody knows the date of the event and that it is not to be looked for, or that it is again
 * (log 0032). The same answer given twice is the same answer.
 */
export async function answerForDate(
  database: Database,
  eventId: string,
  isLeftUndated: boolean
): Promise<UndatedOutcome> {
  return runTransaction(database, async (transaction) => {
    const event = await transaction.find(events, eventId)
    const summary = await findEventSummary(transaction, eventId)
    if (event === null || summary === undefined) return { kind: "missing" }
    if (!isDateUnknown(fromSpanColumns(event))) return { kind: "dated" }
    if (event.is_left_undated !== isLeftUndated) {
      await transaction.update(events, eventId, {
        is_left_undated: isLeftUndated,
        updated_at: new Date().toISOString(),
      })
    }
    return { kind: "answered", event: summary }
  })
}