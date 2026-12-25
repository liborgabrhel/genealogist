import { type Database } from "remix/data-table"

import {
  findLifeEvents,
  LIFE_EVENT_KEYS,
  type RecordedLifeEvent,
  type RecordedLifeEvents,
  removeDeath,
  saveLifeEvent,
} from "./life-events.server.ts"
import { type PersonData, toPersonColumns } from "./persons.server.ts"
import { persons, type PersonRow } from "./tables.ts"

export type PersonRecord = PersonRow & RecordedLifeEvents

/** The person with their own birth and death, or `null` when there is none with the id. */
export async function findPerson(
  database: Database,
  id: string
): Promise<PersonRecord | null> {
  const person = await database.find(persons, id)
  return person && { ...person, ...(await findLifeEvents(database, id)) }
}

/** Whether the form takes the recorded death away from the person. */
export function isRemoved(
  death: RecordedLifeEvent | null,
  { deathToRemove }: PersonData
): boolean {
  return death !== null && death.id === deathToRemove
}

/** Writes the form of a person over what the archive has. */
export async function updatePerson(
  transaction: Database,
  recorded: PersonRecord,
  person: PersonData
): Promise<void> {
  const isDeathRemoved = isRemoved(recorded.death, person)
  await transaction.update(persons, recorded.id, {
    ...toPersonColumns(person),
    // A recorded death says more than the switch.
    is_alive: person.isAlive && (recorded.death === null || isDeathRemoved),
    updated_at: new Date().toISOString(),
  })
  for (const key of LIFE_EVENT_KEYS) {
    const { [key]: change } = person
    await saveLifeEvent(transaction, recorded.id, key, recorded[key], change)
  }
  if (recorded.death !== null && isDeathRemoved) {
    await removeDeath(transaction, recorded.id, recorded.death)
  }
}