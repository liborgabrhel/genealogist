import { type Database } from "remix/data-table"
import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { findEventList } from "../../data/event-list.server.ts"
import { findEventSummary } from "../../data/event-summary.server.ts"
import { listEventTypes } from "../../data/event-types.server.ts"
import { followFormMessage } from "../../middleware/take-message.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import {
  dropMissingPersons,
  parseEventForm,
  readEventValues,
} from "../persons/event-form.ts"
import { describeEventRefusal } from "../persons/event-refusal.ts"
import { saveEvent } from "../persons/save-event.ts"
import { readEventEntry, writeSaved } from "./event-entry.ts"
import { EventsPage } from "./events-page.tsx"
import {
  dropEmptyParams,
  hrefToClosedEntry,
  hrefToEvents,
  isAtDate,
  readEventsView,
  readShownEventId,
  readUnreadYears,
} from "./events-view.ts"

/** Shows the events with the form of a new one beside them (15w). */
export const openEntry = createAction(
  routes.events.addEvent,
  async ({ database, render, url }) => {
    // The event is saved and the form would keep it, ready to be saved again.
    const nextForm = followFormMessage()
    if (nextForm !== undefined) return nextForm

    const address = dropEmptyParams(url)
    if (address !== undefined) return redirect(address)
    const { entry, events } = await readPage(database, url)
    if (entry === undefined) return redirect(hrefToClosedEntry(events.view))
    return render(
      <EventsPage
        entry={entry}
        events={events}
        focusedId={readShownEventId(url)}
        isFocusAtDate={isAtDate(url)}
        unreadYears={readUnreadYears(url)}
      />
    )
  }
)

/** Saves the event and leaves the form open for the next one, or returns it with what is wrong with it. */
export const submitEntry = createAction(
  routes.events.createEvent,
  async ({ database, formData, render, url }) => {
    const { errors, event } = parseEventForm(
      formData,
      await listEventTypes(database)
    )
    const outcome =
      event === undefined
        ? undefined
        : await saveEvent(database, event, async (transaction, id) => ({
            // The page says the rest, which depends on what it shows.
            isInForm: true,
            text: writeSaved((await findEventSummary(transaction, id))!),
            tone: "info",
          }))

    if (outcome?.kind === "saved") {
      const view = { ...readEventsView(url), entry: { after: outcome.id } }
      return redirectWithMessage(hrefToEvents(view), outcome.message)
    }

    const { entry, events } = await readPage(database, url)
    if (entry === undefined) return redirect(hrefToClosedEntry(events.view))
    const canRetry = outcome?.kind === "refused"
    return render(
      <EventsPage
        entry={{
          ...entry,
          returned: {
            canRetry,
            errors:
              outcome === undefined ? errors : describeEventRefusal(outcome),
          },
          values: dropMissingPersons(readEventValues(formData), entry.persons),
        }}
        events={events}
      />,
      { status: canRetry ? 503 : 400 }
    )
  }
)

async function readPage(database: Database, url: URL) {
  const events = await findEventList(database, readEventsView(url))
  return { entry: await readEventEntry(database, events.view), events }
}