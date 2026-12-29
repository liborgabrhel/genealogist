import { type Database } from "remix/data-table"

import {
  type EventSummary,
  findEventSummary,
} from "../../data/event-summary.server.ts"
import { listEventTypeSuggestions } from "../../data/event-types.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type Message } from "../../utils/message.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { type Suggestion } from "../../utils/public/suggestions.ts"
import { type EventValues, toPresetValues } from "../persons/event-form.ts"
import { describeEntryPage } from "../persons/event-page-note.ts"
import { tellEvent } from "../persons/event-title.ts"
import { offerMarriage, writeKept } from "../persons/saved-event-message.ts"
import { type EventsView } from "./events-view.ts"

/** What the form of a new event beside the others is drawn from (15w). */
export type EventEntry = {
  /** What is offered as the type. */
  eventTypes: Suggestion[]
  /** Everybody in the archive. */
  persons: PersonChoice[]
  /** The form as it came back with something wrong. */
  returned?: { canRetry: boolean; errors: FieldErrors }
  /** What it says of the event it has saved last. */
  saved?: Message
  values: EventValues
}

/**
 * Reads the form that is open beside the events; `undefined` when none is. What it says of the event it has
 * saved is read from the archive each time, so it is true on every page and after every correction.
 */
export async function readEventEntry(
  database: Database,
  view: EventsView
): Promise<EventEntry | undefined> {
  if (view.entry === undefined) return undefined
  const persons = await findPersonChoices(database)
  // Without a person there is nobody to write an event of.
  if (persons.length === 0) return undefined
  const { after } = view.entry
  const summary =
    after === undefined ? undefined : await findEventSummary(database, after)
  return {
    eventTypes: await listEventTypeSuggestions(database),
    persons,
    ...(summary && {
      saved: await describeEntry(database, { id: after!, summary }, view),
    }),
    values: toPresetValues({}, summary ?? {}),
  }
}

async function describeEntry(
  database: Database,
  event: { id: string; summary: EventSummary },
  view: EventsView
): Promise<Message> {
  const { summary } = event
  return {
    notes: [
      { text: writeKept(summary.place !== null) },
      ...(await describeEntryPage(database, event, view)),
      ...(await offerMarriage(database, summary, { kind: "events", view })),
    ],
    text: writeSaved(summary),
    tone: "info",
  }
}

export const writeSaved = (summary: EventSummary): string =>
  tellEvent("Uloženo —", summary)