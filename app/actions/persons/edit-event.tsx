import { createAction } from "remix/router"

import { type EventRecord, findEvent } from "../../data/event-record.server.ts"
import {
  listEventTypes,
  listEventTypeSuggestions,
} from "../../data/event-types.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { isAtDate } from "../events/events-view.ts"
import { changeEvent } from "./change-event.ts"
import { EditEventPage } from "./edit-event-page.tsx"
import {
  dropMissingPersons,
  type EventValues,
  parseEventCorrection,
  readEventValues,
  toRecordedValues,
} from "./event-form.ts"
import {
  type EventOriginAddress,
  hrefToEventOrigin,
  readEventOrigin,
  readEventsAddress,
  readPersonAddress,
  renderMissingEvent,
} from "./event-origin.tsx"
import { describeEventRefusal } from "./event-refusal.ts"

/** The form as it comes back, and why. */
type Unsaved = { canRetry?: boolean; errors: FieldErrors; values: EventValues }

type FormState = { isAtDate?: boolean; unsaved?: Unsaved }

/** Shows the form of an event over the page of a person, filled in with what the archive has (15j). */
export const openPersonEvent = createAction(
  routes.persons.editEvent,
  (context) => {
    const { eventId, personId } = context.params
    return renderForm(
      context,
      readPersonAddress(personId, context.url),
      eventId
    )
  }
)

/** The same form over the page of all events. */
export const openArchiveEvent = createAction(
  routes.events.editEvent,
  (context) =>
    renderForm(
      context,
      readEventsAddress(context.url),
      context.params.eventId,
      { isAtDate: isAtDate(context.url) }
    )
)

export const submitPersonEvent = createAction(
  routes.persons.updateEvent,
  (context) => {
    const { eventId, personId } = context.params
    return submitForm(
      context,
      readPersonAddress(personId, context.url),
      eventId
    )
  }
)

export const submitArchiveEvent = createAction(
  routes.events.updateEvent,
  (context) =>
    submitForm(context, readEventsAddress(context.url), context.params.eventId)
)

/** Saves the correction and closes the form, or returns it with what is wrong with it. */
async function submitForm(
  context: Pick<AppContext, "database" | "formData" | "render">,
  address: EventOriginAddress,
  eventId: string
) {
  const { database, formData } = context
  const recorded = await findEvent(database, eventId)
  if (recorded === undefined) return renderForm(context, address, eventId)

  const values = readEventValues(formData)
  const { correction, errors, placedIds } = parseEventCorrection(
    formData,
    await listEventTypes(database),
    recorded
  )
  if (correction === undefined) {
    const unsaved = { errors, values }
    return renderForm(context, address, eventId, { unsaved }, 400)
  }

  const outcome = await changeEvent(
    database,
    eventId,
    { correction, placedIds },
    address
  )
  if (outcome.kind === "saved") {
    return redirectWithMessage(hrefToEventOrigin(address), outcome.message)
  }
  if (outcome.kind === "missing") return renderForm(context, address, eventId)
  const canRetry = outcome.kind === "refused"
  return renderForm(
    context,
    address,
    eventId,
    { unsaved: { canRetry, errors: describeEventRefusal(outcome), values } },
    canRetry ? 503 : 400
  )
}

/** The form over the page it was opened from, unless one of the two is not in the archive any more. */
async function renderForm(
  context: Pick<AppContext, "database" | "render">,
  address: EventOriginAddress,
  eventId: string,
  { isAtDate: isOpenedAtDate, unsaved }: FormState = {},
  status = 200
) {
  const { database, render } = context
  const origin = await readEventOrigin(database, address)
  const event = await findEvent(database, eventId)
  if (origin === undefined || event === undefined) {
    return renderMissingEvent(context, address, eventId, origin)
  }
  const persons = await findPersonChoices(database)
  return render(
    <EditEventPage
      canRetry={unsaved?.canRetry}
      errors={unsaved?.errors}
      event={event}
      eventTypes={await listEventTypeSuggestions(database)}
      isAtDate={isOpenedAtDate}
      isUnsaved={unsaved !== undefined}
      origin={origin}
      persons={persons}
      values={
        unsaved === undefined
          ? toRecordedValues(event)
          : dropMissingPersons(withUnplaced(unsaved.values, event), persons)
      }
    />,
    { status }
  )
}

/**
 * Whoever moved to one of the two fields has no answer of their own in the form that was sent. They get it
 * back, so that the form can ask about them again once they are taken out of the field.
 */
function withUnplaced(
  values: EventValues,
  { unplacedIds }: EventRecord
): EventValues {
  const unplaced = unplacedIds.map((id) => [id, "unplaced"] as const)
  return {
    ...values,
    placements: { ...Object.fromEntries(unplaced), ...values.placements },
  }
}