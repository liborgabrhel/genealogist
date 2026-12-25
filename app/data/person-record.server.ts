import { type Database } from "remix/data-table"

import {
  findLifeEvents,
  LIFE_EVENT_KEYS,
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

/** Writes the form of a person over what the archive has. */
export async function updatePerson(
  transaction: Database,
  recorded: PersonRecord,
  person: PersonData
): Promise<void> {
  await transaction.update(persons, recorded.id, {
    ...toPersonColumns(person),
    updated_at: new Date().toISOString(),
  })
  for (const key of LIFE_EVENT_KEYS) {
    if (key === "death" && person.isAlive) continue
    const { [key]: change } = person
    await saveLifeEvent(transaction, recorded.id, key, recorded[key], change)
  }
  if (person.isAlive && recorded.death !== null) {
    await removeDeath(transaction, recorded.id, recorded.death)
  }
}