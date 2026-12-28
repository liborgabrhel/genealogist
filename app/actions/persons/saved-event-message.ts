import { type Database } from "remix/data-table"

import { findEventSummary } from "../../data/event-summary.server.ts"
import { persons } from "../../data/tables.ts"
import { chooseWording, type Message } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

/**
 * What the form that stays open says of the event it has saved, and what of it is still filled in (15f).
 *
 * @param keptPersonId The person of the page, when they stay chosen.
 */
export async function describeSavedEvent(
  transaction: Database,
  eventId: string,
  keptPersonId: string | undefined
): Promise<Message> {
  const { name, ownerNames, place, typeName } = (await findEventSummary(
    transaction,
    eventId
  ))!
  const wordings = [`Uloženo — ${typeName}`]
  if (name !== null) wordings.unshift(`Uloženo — ${name}`)
  else if (ownerNames.length > 0) {
    wordings.unshift(`Uloženo — ${typeName}: ${ownerNames.join(", ")}`)
  }

  const person =
    keptPersonId === undefined
      ? null
      : await transaction.find(persons, keptPersonId)
  return {
    isInForm: true,
    notes: [
      {
        text: writeKept(
          place !== null,
          person && writePersonName(person.first_name, person.last_name)
        ),
      },
    ],
    text: chooseWording(wordings),
    tone: "info",
  }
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