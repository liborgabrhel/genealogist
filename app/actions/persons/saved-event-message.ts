import { type Database } from "remix/data-table"

import {
  type EventSummary,
  findEventSummary,
} from "../../data/event-summary.server.ts"
import { type NewEvent } from "../../data/new-event.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { findRefusal } from "../../data/relationship-refusal.server.ts"
import { persons } from "../../data/tables.ts"
import { routes } from "../../routes.ts"
import {
  chooseWording,
  type Message,
  type MessageNote,
} from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { toSearchParams } from "./persons-view.ts"
import { toRelationshipPresetParams } from "./relationship-preset.ts"

/** The form the event was written in. */
export type EventForm = {
  /** The person of the page, who stays in the form when the event has them. */
  personId: string
  /** The list the page of the person leads back to. */
  view: PersonListView
}

/** What the form that stays open says of the event it has saved, and what of it is still filled in (15f). */
export async function describeSavedEvent(
  transaction: Database,
  eventId: string,
  { ownerIds, relatedIds }: Pick<NewEvent, "ownerIds" | "relatedIds">,
  { personId, view }: EventForm
): Promise<Message> {
  const summary = (await findEventSummary(transaction, eventId))!
  const person = [...ownerIds, ...relatedIds].includes(personId)
    ? await transaction.find(persons, personId)
    : null
  return {
    isInForm: true,
    notes: [
      {
        text: writeKept(
          summary.place !== null,
          person && writePersonName(person.first_name, person.last_name)
        ),
      },
      ...(await offerMarriage(transaction, summary, { personId, view })),
    ],
    text: writeSavedEvent(summary),
    tone: "info",
  }
}

/** Which event is saved: by its own name, or by its type and whose it is. */
export function writeSavedEvent({
  name,
  owners,
  typeName,
}: EventSummary): string {
  const wordings = [`Uloženo — ${typeName}`]
  if (name !== null) wordings.unshift(`Uloženo — ${name}`)
  else if (owners.length > 0) {
    wordings.unshift(`Uloženo — ${typeName}: ${writeNames(owners)}`)
  }
  return chooseWording(wordings)
}

const writeNames = (people: { name: string }[]) =>
  people.map((person) => person.name).join(", ")

/**
 * Leads from the wedding of two to their marriage, when the archive does not have them as partners, nor as
 * former ones. The form lies over the page of the person this one is about, when the wedding is theirs.
 */
export async function offerMarriage(
  transaction: Database,
  { owners, typeKey }: EventSummary,
  { personId, view }: EventForm
): Promise<MessageNote[]> {
  const [first, second] = owners
  if (typeKey !== "marriage" || first === undefined || second === undefined) {
    return []
  }
  if (owners.length > 2) return []
  const [person, relative] =
    second.id === personId ? [second, first] : [first, second]
  const refusal = await findRefusal(transaction, {
    personId: person.id,
    relativeId: relative.id,
    type: "spouse",
  })
  if (refusal !== undefined) return []
  return [
    {
      text: "V archivu spolu zatím nemají zapsané manželství.",
      link: {
        label: "Přidat manželství",
        path: routes.persons.addRelationship.href(
          { personId: person.id },
          {
            searchParams: {
              ...toSearchParams(view),
              ...toRelationshipPresetParams({
                partnership: "spouse",
                relativeId: relative.id,
                role: "partner",
              }),
            },
          }
        ),
        spokenLabel: `Přidat manželství: ${writeNames([person, relative])}`,
      },
    },
  ]
}

function writeKept(isPlaceKept: boolean, personName: string | null): string {
  if (personName === null) {
    return isPlaceKept
      ? "Vyplněné zůstaly typ a místo."
      : "Vyplněný zůstal jen typ."
  }
  return isPlaceKept
    ? `Vyplněné zůstaly typ, místo a osoba ${personName}.`
    : `Vyplněné zůstaly typ a osoba ${personName}.`
}