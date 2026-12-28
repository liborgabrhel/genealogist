import { createAction } from "remix/router"

import { runTransaction } from "../../data/database.server.ts"
import {
  deleteEvent,
  type EventDeletion,
} from "../../data/event-deletion.server.ts"
import { findEvent } from "../../data/event-record.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { readText } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { refuseSave } from "../refuse-save.ts"
import { DeleteEventPage } from "./delete-event-page.tsx"
import { writeDeletedEvent } from "./event-deletion-sentences.ts"
import { ASKED_VERSION, writeEventVersion } from "./event-version.ts"
import { describeLostDeaths } from "./lost-death-notes.ts"
import { toEventLinkId } from "./person-timeline.tsx"
import {
  hrefToPerson,
  readPersonsView,
  toSearchParams,
} from "./persons-view.ts"

/** As many as a message has. */
const LINE_COUNT = 3

/** Asks whether to delete the event and says whose timelines it leaves (15m). */
export const askToDeleteEvent = createAction(
  routes.persons.askToDeleteEvent,
  (context) => renderQuestion(context, context.params)
)

/**
 * Deletes the event for everybody and offers the way back. It asks again when the database refused it,
 * and when the event is not the one that was asked about any more.
 */
export const submitEventDeletion = createAction(
  routes.persons.deleteEvent,
  async (context) => {
    const { database, formData, params, url } = context
    const { eventId, personId } = params
    let deletion: EventDeletion | "changed" | null = null
    const refusal = await refuseSave(async () => {
      deletion = await runTransaction(database, async (transaction) => {
        const stored = await findEvent(transaction, eventId)
        const askedVersion = readText(formData, ASKED_VERSION)
        if (
          stored !== undefined &&
          writeEventVersion(stored) !== askedVersion
        ) {
          return "changed"
        }
        return deleteEvent(transaction, eventId)
      })
    }, "Smazat")
    if (refusal !== undefined) {
      return renderQuestion(context, params, { refusal, status: 503 })
    }
    if (deletion === "changed") {
      return renderQuestion(context, params, { isChanged: true, status: 409 })
    }
    if (deletion === null) return renderQuestion(context, params)

    const view = readPersonsView(url)
    const { changeId, event, withoutDeath } = deletion as EventDeletion
    const notes = describeLostDeaths(withoutDeath, LINE_COUNT, view)
    return redirectWithMessage(hrefToPerson(personId, view), {
      action: {
        focusId: toEventLinkId(eventId),
        label: "Vrátit",
        path: routes.persons.restoreEvent.href(
          { changeId, personId },
          { searchParams: toSearchParams(view) }
        ),
      },
      ...(notes.length > 0 && { notes }),
      text: writeDeletedEvent(event),
      tone: "success",
    })
  }
)

type Answer = { isChanged?: boolean; refusal?: string; status?: number }

/** The question over the page of the person, unless one of the two is not in the archive any more. */
async function renderQuestion(
  { database, render, url }: Pick<AppContext, "database" | "render" | "url">,
  { eventId, personId }: { eventId: string; personId: string },
  { isChanged = false, refusal, status = 200 }: Answer = {}
) {
  const profile = await findPersonProfile(database, personId)
  if (profile === null) {
    return renderMissingRecord({ render }, { id: personId, kind: "person" })
  }
  const view = readPersonsView(url)
  const event = await findEvent(database, eventId)
  if (event === undefined) {
    return renderMissingRecord(
      { render },
      { href: hrefToPerson(personId, view), id: eventId, kind: "event" }
    )
  }
  return render(
    <DeleteEventPage
      event={event}
      isChanged={isChanged}
      persons={await findPersonChoices(database)}
      profile={profile}
      refusal={refusal}
      view={view}
    />,
    { status }
  )
}