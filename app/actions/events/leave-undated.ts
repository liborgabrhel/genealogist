import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { findEventPage } from "../../data/event-list.server.ts"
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
import { hrefToEventDate, hrefToEvents, toEventsParams } from "./events-view.ts"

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
    const found = await findEventPage(database, eventId)
    const page = found?.page ?? view.page
    return redirect(hrefToEvents({ ...view, page }, eventId), 303)
  }
  return redirectWithMessage(
    hrefToEventDate(view, eventId),
    isLeftUndated
      ? {
          action: {
            focusId,
            label: "Označit k dohledání",
            path: routes.events.askForDate.href(
              { eventId },
              { searchParams: toEventsParams(view) }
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