import { type Database } from "remix/data-table"

import { type EventRole } from "./event-columns.ts"
import { type Gender } from "./genders.ts"
import {
  findLifeEvents,
  type LifeEventChange,
  saveLifeEvent,
} from "./life-events.server.ts"
import { newRow } from "./new-row.ts"
import { personEvents, persons } from "./tables.ts"

/** What the form of a person says, for a new one and one that is there. */
export type PersonData = {
  firstName: string | null
  lastName: string
  birthLastName: string | null
  isAlive: boolean
  gender: Gender | null
  nationality: string | null
  ethnicity: string | null
  religiousAffiliation: string | null
  note: string | null
  birth: LifeEventChange
  /** Of somebody marked as living nothing changes. */
  death: LifeEventChange
  /** The id of the death the form said it would take away. One written since it was opened stays. */
  deathToRemove: string | null
}

export type NewPerson = PersonData & {
  eventsToConnect: { id: string; role: EventRole }[]
}

export async function isPersonKnown(
  database: Database,
  id: string
): Promise<boolean> {
  return (await database.query(persons).where({ id }).count()) > 0
}

/**
 * Writes a person with their birth, their death and the links to the events that exist.
 *
 * @returns The id they were given.
 */
export async function createPerson(
  transaction: Database,
  person: NewPerson
): Promise<string> {
  const personRow = newRow()
  await transaction.create(persons, {
    ...personRow,
    ...toPersonColumns(person),
  })

  await saveLifeEvent(transaction, personRow.id, "birth", null, person.birth)
  await saveLifeEvent(transaction, personRow.id, "death", null, person.death)

  if (person.eventsToConnect.length > 0) {
    await transaction.createMany(
      personEvents,
      person.eventsToConnect.map(({ id, role }) => ({
        person_id: personRow.id,
        event_id: id,
        role,
      }))
    )
  }

  // A death among the other events says more than the switch, which is on from the start (12f).
  if (person.isAlive) {
    const { death } = await findLifeEvents(transaction, personRow.id)
    if (death !== null) {
      await transaction.update(persons, personRow.id, { is_alive: false })
    }
  }
  return personRow.id
}

export function toPersonColumns(person: PersonData) {
  const { birthLastName, lastName } = person
  return {
    first_name: person.firstName,
    last_name: lastName,
    // Empty means the same as today (12b).
    birth_last_name: birthLastName === lastName ? null : birthLastName,
    is_alive: person.isAlive,
    gender: person.gender,
    nationality: person.nationality,
    ethnicity: person.ethnicity,
    religious_affiliation: person.religiousAffiliation,
    note: person.note,
  }
}