import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { findEventList, findEventPlace } from "../../data/event-list.server.ts"
import {
  answerForDate,
  type UndatedOutcome,
} from "../../data/undated-events.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { toDateActionId } from "../persons/event-link-id.ts"
import {
  readEventsAddress,
  renderMissingEvent,
} from "../persons/event-origin.tsx"
import { tellEvent } from "../persons/event-title.ts"
import { refuseSave } from "../refuse-save.ts"
import { findNeighbourIds } from "./find-neighbour-ids.ts"
import {
  type EventsView,
  hrefToEventDate,
  hrefToEvents,
  toEventsOriginParams,
} from "./events-view.ts"

/** Remembers that nobody knows the date of an event, and offers the way back (15r). */
export const leaveUndated = createAction(
  routes.events.leaveUndated,
  (context) => submitAnswer(context, context.params.eventId, true)
)

/** The way back: the date is to be looked for again. */
export const askForDate = createAction(routes.events.askForDate, (context) =>
  submitAnswer(context, context.params.eventId, false)
)

async function submitAnswer(
  context: Pick<AppContext, "database" | "render" | "url">,
  eventId: string,
  isLeftUndated: boolean
) {
  const { database, url } = context
  const address = readEventsAddress(url)
  const { view } = address
  const focusId = toDateActionId(eventId)
  // Only a function that is called later changes it, which the type would not see.
  const result: { outcome: UndatedOutcome | null } = { outcome: null }
  const nextId = view.isDateMissing
    ? await findNextId(database, view, eventId)
    : eventId
  const refusal = await refuseSave(async () => {
    result.outcome = await answerForDate(database, eventId, isLeftUndated)
  })
  if (refusal !== undefined) {
    return redirectWithMessage(hrefToEventDate(view, eventId), {
      action: {
        focusId,
        label: "Zkusit znovu",
        path: url.pathname + url.search,
      },
      text: refusal,
      tone: "danger",
    })
  }

  const { outcome } = result
  if (outcome === null || outcome.kind === "missing") {
    return renderMissingEvent(context, address, eventId, undefined)
  }
  if (outcome.kind === "dated") {
    // The card shows the date it has got meanwhile, by which it may be on another page.
    const place = await findEventPlace(database, eventId, view)
    if (place.kind === "shown") {
      const { page } = place
      return redirect(hrefToEvents({ ...view, page }, eventId), 303)
    }
    const otherId = await findNextId(database, view, eventId)
    const path =
      view.isDateMissing || otherId === undefined
        ? hrefToEventDate(view, otherId)
        : hrefToEvents(view, otherId)
    return redirectWithMessage(path, {
      text: "Událost už neodpovídá filtru.",
      tone: "info",
    })
  }
  return redirectWithMessage(
    isLeftUndated
      ? hrefToEventDate(view, nextId)
      : hrefToEventDate(await findPageOf(database, view, eventId), eventId),
    isLeftUndated
      ? {
          action: {
            focusId,
            label: "Označit k dohledání",
            path: routes.events.askForDate.href(
              { eventId },
              { searchParams: toEventsOriginParams(view) }
            ),
          },
          text: tellEvent("Datum ponecháno neznámé —", outcome.event),
          tone: "info",
        }
      : {
          text: tellEvent("Datum označeno k dohledání —", outcome.event),
          tone: "info",
        }
  )
}

/** An event that is back among the missing dates may need a page more than there was without it. */
async function findPageOf(
  database: AppContext["database"],
  view: EventsView,
  eventId: string
): Promise<EventsView> {
  const place = await findEventPlace(database, eventId, view)
  return place.kind === "shown" ? { ...view, page: place.page } : view
}

/**
 * The filter of missing dates leaves the event out once it is answered, and the focus goes on (15r). An event
 * that is out of it already, by an answer sent twice, has no neighbour there, and the first one stands in.
 */
async function findNextId(
  database: AppContext["database"],
  view: EventsView,
  eventId: string
): Promise<string | undefined> {
  const events = await findEventList(database, view)
  return (
    findNeighbourIds(events, eventId)[0] ??
    events.rows.find(({ id }) => id !== eventId)?.id
  )
}