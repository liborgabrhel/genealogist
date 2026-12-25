import { type Database } from "remix/data-table"

import { writePersonName } from "../utils/person-name.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { toSpanColumns } from "./date-columns.ts"
import { type EventRole } from "./event-columns.ts"
import { saveEventTypes } from "./event-types.server.ts"
import { type Gender } from "./genders.ts"
import {
  findLifeEvents,
  type LifeEventChange,
  saveLifeEvent,
} from "./life-events.server.ts"
import { newRow } from "./new-row.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { events, personEvents, persons } from "./tables.ts"

/** `name` tells somebody without a first name by their role. */
export type PersonListItem = { id: string; name: string }

export type NewEvent = {
  /** The type stands in for a missing name. */
  name: string | null
  /** The name of the type; one that no type has makes a new type. */
  type: string
  date: DateSpan
  place: string | null
  note: string | null
  role: EventRole
}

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
  eventsToCreate: NewEvent[]
  eventsToConnect: { id: string; role: EventRole }[]
}

/** Everybody by their first name, for a choice in a form. The list has `findPersonList()`. */
export async function listPersons(
  database: Database
): Promise<PersonListItem[]> {
  const people = await database
    .query(persons)
    .select("id", "first_name", "last_name")
    .orderBy("first_name")
    .orderBy("last_name")
    .all()
  const roles = await findPersonRoles(
    database,
    people.map(({ id }) => id)
  )
  return people.map(({ first_name, id, last_name }) => ({
    id,
    name: writePersonName(first_name, last_name, roles.get(id)),
  }))
}

export async function isPersonKnown(
  database: Database,
  id: string
): Promise<boolean> {
  return (await database.query(persons).where({ id }).count()) > 0
}

/** Writes a person together with their events and the links to the existing ones. */
export async function createPerson(
  transaction: Database,
  person: NewPerson
): Promise<void> {
  const personRow = newRow()
  await transaction.create(persons, {
    ...personRow,
    ...toPersonColumns(person),
  })

  await saveLifeEvent(transaction, personRow.id, "birth", null, person.birth)
  await saveLifeEvent(transaction, personRow.id, "death", null, person.death)

  const typeIds = await saveEventTypes(
    transaction,
    person.eventsToCreate.map(({ type }) => type)
  )
  const links = [...person.eventsToConnect]
  for (const { date, name, note, place, role, type } of person.eventsToCreate) {
    const eventRow = newRow()
    await transaction.create(events, {
      ...eventRow,
      name,
      type_id: typeIds.get(type)!,
      ...toSpanColumns(date),
      place,
      note,
    })
    links.push({ id: eventRow.id, role })
  }
  if (links.length > 0) {
    await transaction.createMany(
      personEvents,
      links.map(({ id, role }) => ({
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