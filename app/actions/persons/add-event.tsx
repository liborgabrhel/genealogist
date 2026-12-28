import { type Database } from "remix/data-table"
import { createAction } from "remix/router"

import { findEventSummary } from "../../data/event-summary.server.ts"
import { listEventTypes } from "../../data/event-types.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { followFormMessage } from "../../middleware/take-message.ts"
import { routes } from "../../routes.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { AddEventPage } from "./add-event-page.tsx"
import {
  parseEventForm,
  readEventValues,
  toPresetValues,
} from "./event-form.ts"
import {
  type EventPreset,
  readEventPreset,
  toEventPresetParams,
} from "./event-preset.ts"
import {
  readPersonOrigin,
  readPersonOriginAddress,
  toPersonOriginParams,
} from "./person-origin.tsx"
import { toSearchParams } from "./persons-view.ts"
import { saveEvent } from "./save-event.ts"
import { describeSavedEvent } from "./saved-event-message.ts"

/** Shows the form of an event of the person, with what stays from the one it has just saved. */
export const openEventForm = createAction(
  routes.persons.addEvent,
  async ({ database, params, render, url }) => {
    // The event is saved and the form would keep it, ready to be saved again.
    const nextForm = followFormMessage()
    if (nextForm !== undefined) return nextForm

    const { personId: id } = params
    const page = await readPage(database, id, url)
    if (page === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const { after } = page.preset
    const last =
      after === undefined ? undefined : await findEventSummary(database, after)
    return render(
      <AddEventPage {...page} values={toPresetValues(page.preset, last, id)} />
    )
  }
)

/** Saves the event and opens the form for the next one, or returns it with what is wrong with it. */
export const submitEventForm = createAction(
  routes.persons.createEvent,
  async ({ database, formData, params, render, url }) => {
    const { personId: id } = params
    const { errors, event } = parseEventForm(
      formData,
      await listEventTypes(database)
    )
    const outcome =
      event === undefined ? undefined : await saveEvent(database, event)

    if (outcome?.kind === "saved") {
      const { ownerIds, relatedIds } = event!
      const preset: EventPreset = {
        after: outcome.id,
        personRole: ownerIds.includes(id)
          ? "own"
          : relatedIds.includes(id)
            ? "related"
            : undefined,
      }
      const origin = readPersonOriginAddress(url)
      return redirectWithMessage(
        routes.persons.addEvent.href(
          { personId: id },
          {
            searchParams: {
              ...toSearchParams(origin.view),
              ...toPersonOriginParams(origin),
              ...toEventPresetParams(preset),
            },
          }
        ),
        await describeSavedEvent(database, outcome.id, preset.personRole && id)
      )
    }

    const page = await readPage(database, id, url)
    if (page === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const isRefused = outcome?.kind === "refused"
    const values = readEventValues(formData)
    // Whoever is not in the archive any more is not left in the form.
    const known = new Set(page.persons.map((person) => person.id))
    return render(
      <AddEventPage
        {...page}
        canRetry={isRefused}
        errors={{ ...errors, ...describeRefusal(outcome) }}
        isUnsaved
        values={{
          ...values,
          owners: values.owners.filter((owner) => known.has(owner)),
          related: values.related.filter((person) => known.has(person)),
        }}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)

/** The page under the form and what the form offers; `undefined` when the person is gone. */
async function readPage(database: Database, personId: string, url: URL) {
  const origin = await readPersonOrigin(database, personId, url)
  if (origin === undefined) return undefined
  const types = await listEventTypes(database)
  return {
    eventTypes: types.map(({ name }) => name),
    origin,
    persons: await findPersonChoices(database),
    preset: readEventPreset(url),
  }
}

function describeRefusal(
  outcome: Awaited<ReturnType<typeof saveEvent>> | undefined
): FieldErrors {
  if (outcome?.kind === "invalid") return outcome.errors
  if (outcome?.kind === "refused") return { "": [outcome.reason] }
  if (outcome?.kind === "missing-person") {
    return {
      "": [
        "Událost se neuložila. Ve výběru byl někdo, kdo už v archivu není. Zkontroluj výběr a ulož událost znovu.",
      ],
    }
  }
  return {}
}