import { createAction } from "remix/router"

import {
  type EventRestoration,
  findDeletedEventId,
  restoreEvent,
} from "../../data/event-deletion.server.ts"
import { persons } from "../../data/tables.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { writeEventRestoration } from "./event-deletion-sentences.ts"
import { toEventLinkId } from "./event-link-id.ts"
import {
  type EventOriginAddress,
  hrefToEventOrigin,
  readEventsAddress,
  readPersonAddress,
} from "./event-origin.tsx"
import { describeEventPage } from "./event-page-note.ts"
import { hrefToList } from "./persons-view.ts"
import { TOO_LATE } from "./restoration-sentences.ts"

/** Brings an event back that was deleted over the page of a person, and leads to that page (15n). */
export const submitPersonEventRestoration = createAction(
  routes.persons.restoreEvent,
  (context) => {
    const { changeId, personId } = context.params
    return submitRestoration(
      context,
      readPersonAddress(personId, context.url),
      changeId
    )
  }
)

/** Brings an event back that was deleted over the page of all events, and leads to it. */
export const submitArchiveEventRestoration = createAction(
  routes.events.restoreEvent,
  (context) =>
    submitRestoration(
      context,
      readEventsAddress(context.url),
      context.params.changeId
    )
)

/** The way back that the message after the deletion offered. */
async function submitRestoration(
  { database, url }: Pick<AppContext, "database" | "url">,
  address: EventOriginAddress,
  changeId: string
) {
  const path = url.pathname + url.search
  // Only a function that is called later changes it, which the type would not see.
  const result: { restoration: EventRestoration | null } = { restoration: null }
  const refusal = await refuseSave(async () => {
    result.restoration = await restoreEvent(database, changeId)
  }, "Vrátit")
  const { restoration } = result

  const page = await findPage(database, address, restoration)
  if (refusal !== undefined) {
    const id = await findDeletedEventId(database, changeId)
    return redirectWithMessage(page, {
      action: {
        ...(id !== null && { focusId: toEventLinkId(id) }),
        label: "Zkusit znovu",
        path,
      },
      text: refusal,
      tone: "danger",
    })
  }
  if (restoration === null) return redirectWithMessage(page, TOO_LATE)

  const message = writeEventRestoration(restoration, path)
  if (address.kind === "events" && restoration.outcome === "returned") {
    const event = { id: restoration.eventId, summary: restoration.event }
    const place = await describeEventPage(database, event, address.view, "Je")
    const notes = [...place, ...(message.notes ?? [])]
    if (notes.length > 0) message.notes = notes
  }
  return redirectWithMessage(page, message)
}

/**
 * The page the event was deleted from. When it is of a person who is gone, that of the first who is left,
 * and the list when nobody is.
 */
async function findPage(
  database: AppContext["database"],
  address: EventOriginAddress,
  restoration: EventRestoration | null
): Promise<string> {
  if (address.kind === "events") return hrefToEventOrigin(address)
  if ((await database.find(persons, address.personId)) !== null) {
    return hrefToEventOrigin(address)
  }
  const personId = restoration?.linkedIds[0]
  return personId === undefined
    ? hrefToList(address.view)
    : hrefToEventOrigin({ ...address, personId })
}