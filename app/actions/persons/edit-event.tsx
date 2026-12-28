import { createAction } from "remix/router"

import { type EventRecord, findEvent } from "../../data/event-record.server.ts"
import {
  listEventTypes,
  listEventTypeSuggestions,
} from "../../data/event-types.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { changeEvent } from "./change-event.ts"
import { EditEventPage } from "./edit-event-page.tsx"
import {
  dropMissingPersons,
  type EventValues,
  parseEventCorrection,
  readEventValues,
  toRecordedValues,
} from "./event-form.ts"
import { describeEventRefusal } from "./event-refusal.ts"
import { hrefToPerson, readPersonsView } from "./persons-view.ts"

type Ids = { eventId: string; personId: string }

/** The form as it comes back, and why. */
type Unsaved = { canRetry?: boolean; errors: FieldErrors; values: EventValues }

/** Shows the form of an event filled in with what the archive has (15j). */
export const openEvent = createAction(routes.persons.editEvent, (context) =>
  renderForm(context, context.params)
)

/** Saves the correction and closes the form, or returns it with what is wrong with it. */
export const submitEvent = createAction(
  routes.persons.updateEvent,
  async (context) => {
    const { database, formData, params, url } = context
    const { eventId, personId } = params
    const recorded = await findEvent(database, eventId)
    if (recorded === undefined) return renderForm(context, params)

    const values = readEventValues(formData)
    const { correction, errors, placedIds } = parseEventCorrection(
      formData,
      await listEventTypes(database),
      recorded
    )
    if (correction === undefined) {
      return renderForm(context, params, { errors, values }, 400)
    }

    const view = readPersonsView(url)
    const outcome = await changeEvent(
      database,
      eventId,
      { correction, placedIds },
      { personId, view }
    )
    if (outcome.kind === "saved") {
      return redirectWithMessage(hrefToPerson(personId, view), outcome.message)
    }
    if (outcome.kind === "missing") return renderForm(context, params)
    const canRetry = outcome.kind === "refused"
    return renderForm(
      context,
      params,
      { canRetry, errors: describeEventRefusal(outcome), values },
      canRetry ? 503 : 400
    )
  }
)

/** The form over the page of the person, unless one of the two is not in the archive any more. */
async function renderForm(
  { database, render, url }: Pick<AppContext, "database" | "render" | "url">,
  { eventId, personId }: Ids,
  unsaved?: Unsaved,
  status = 200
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
  const persons = await findPersonChoices(database)
  return render(
    <EditEventPage
      canRetry={unsaved?.canRetry}
      errors={unsaved?.errors}
      event={event}
      eventTypes={await listEventTypeSuggestions(database)}
      isUnsaved={unsaved !== undefined}
      persons={persons}
      profile={profile}
      values={
        unsaved === undefined
          ? toRecordedValues(event)
          : dropMissingPersons(withUnplaced(unsaved.values, event), persons)
      }
      view={view}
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