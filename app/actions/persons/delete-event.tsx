import { createAction } from "remix/router"

import { runTransaction } from "../../data/database.server.ts"
import {
  deleteEvent,
  type EventDeletion,
} from "../../data/event-deletion.server.ts"
import { findEvent } from "../../data/event-record.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { readText } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { DeleteEventPage } from "./delete-event-page.tsx"
import { writeDeletedEvent } from "./event-deletion-sentences.ts"
import { toEventLinkId } from "./event-link-id.ts"
import {
  type EventOriginAddress,
  getPersonsView,
  hrefToEventOrigin,
  hrefToEventRestoration,
  readEventOrigin,
  readEventsAddress,
  readPersonAddress,
  renderMissingEvent,
} from "./event-origin.tsx"
import { ASKED_VERSION, writeEventVersion } from "./event-version.ts"
import { describeLostDeaths } from "./lost-death-notes.ts"

/** As many as a message has. */
const LINE_COUNT = 3

/** Asks over the page of a person whether to delete the event, and says whose timelines it leaves (15m). */
export const askToDeletePersonEvent = createAction(
  routes.persons.askToDeleteEvent,
  (context) => {
    const { eventId, personId } = context.params
    const address = readPersonAddress(personId, context.url)
    return renderQuestion(context, address, eventId)
  }
)

/** The same question over the page of all events. */
export const askToDeleteArchiveEvent = createAction(
  routes.events.askToDeleteEvent,
  (context) => {
    const address = readEventsAddress(context.url)
    return renderQuestion(context, address, context.params.eventId)
  }
)

export const submitPersonEventDeletion = createAction(
  routes.persons.deleteEvent,
  (context) => {
    const { eventId, personId } = context.params
    const address = readPersonAddress(personId, context.url)
    return submitDeletion(context, address, eventId)
  }
)

export const submitArchiveEventDeletion = createAction(
  routes.events.deleteEvent,
  (context) => {
    const address = readEventsAddress(context.url)
    return submitDeletion(context, address, context.params.eventId)
  }
)

/**
 * Deletes the event for everybody and offers the way back. It asks again when the database refused it,
 * and when the event is not the one that was asked about any more.
 */
async function submitDeletion(
  context: Pick<AppContext, "database" | "formData" | "render">,
  address: EventOriginAddress,
  eventId: string
) {
  const { database, formData } = context
  let deletion: EventDeletion | "changed" | null = null
  const refusal = await refuseSave(async () => {
    deletion = await runTransaction(database, async (transaction) => {
      const stored = await findEvent(transaction, eventId)
      const askedVersion = readText(formData, ASKED_VERSION)
      if (stored !== undefined && writeEventVersion(stored) !== askedVersion) {
        return "changed"
      }
      return deleteEvent(transaction, eventId)
    })
  }, "Smazat")
  if (refusal !== undefined) {
    const answer = { refusal, status: 503 }
    return renderQuestion(context, address, eventId, answer)
  }
  if (deletion === "changed") {
    const answer = { isChanged: true, status: 409 }
    return renderQuestion(context, address, eventId, answer)
  }
  if (deletion === null) return renderQuestion(context, address, eventId)

  const { changeId, event, withoutDeath } = deletion as EventDeletion
  const view = getPersonsView(address)
  const notes = describeLostDeaths(withoutDeath, LINE_COUNT, view)
  return redirectWithMessage(hrefToEventOrigin(address), {
    action: {
      focusId: toEventLinkId(eventId),
      label: "Vrátit",
      path: hrefToEventRestoration(address, changeId),
    },
    ...(notes.length > 0 && { notes }),
    text: writeDeletedEvent(event),
    tone: "success",
  })
}

type Answer = { isChanged?: boolean; refusal?: string; status?: number }

/** The question over the page it was opened from, unless one of the two is not in the archive any more. */
async function renderQuestion(
  context: Pick<AppContext, "database" | "render">,
  address: EventOriginAddress,
  eventId: string,
  { isChanged = false, refusal, status = 200 }: Answer = {}
) {
  const { database, render } = context
  const origin = await readEventOrigin(database, address)
  const event = await findEvent(database, eventId)
  if (origin === undefined || event === undefined) {
    return renderMissingEvent(context, address, eventId, origin)
  }
  return render(
    <DeleteEventPage
      event={event}
      isChanged={isChanged}
      origin={origin}
      persons={await findPersonChoices(database)}
      refusal={refusal}
    />,
    { status }
  )
}