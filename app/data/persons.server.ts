import { type Database } from "remix/data-table"

import { type DateSpan } from "../utils/public/date-text.ts"
import { runTransaction } from "./database.server.ts"
import { toSpanColumns } from "./date-columns.ts"
import { type EventRole } from "./event-columns.ts"
import { saveEventTypes } from "./event-types.server.ts"
import { newRow } from "./new-row.ts"
import { events, personEvents, persons, type PersonRow } from "./tables.ts"

export type PersonListItem = Pick<PersonRow, "id" | "first_name" | "last_name">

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

export type NewPerson = {
  firstName: string
  lastName: string
  birthLastName: string | null
  isAlive: boolean
  gender: string | null
  nationality: string | null
  ethnicity: string | null
  religiousAffiliation: string | null
  note: string | null
  eventsToCreate: NewEvent[]
  eventsToConnect: { id: string; role: EventRole }[]
}

export function listPersons(
  database: Database,
  firstBy: "first_name" | "last_name"
): Promise<PersonListItem[]> {
  return database
    .query(persons)
    .select("id", "first_name", "last_name")
    .orderBy(firstBy)
    .orderBy(firstBy === "last_name" ? "first_name" : "last_name")
    .all()
}

export async function isPersonKnown(
  database: Database,
  id: string
): Promise<boolean> {
  return (await database.query(persons).where({ id }).count()) > 0
}

/** Writes a person together with their new events and the links to the existing ones. */
export function createPerson(
  database: Database,
  person: NewPerson
): Promise<void> {
  return runTransaction(database, async (transaction) => {
    const personRow = newRow()
    await transaction.create(persons, {
      ...personRow,
      first_name: person.firstName,
      last_name: person.lastName,
      birth_last_name: person.birthLastName,
      is_alive: person.isAlive,
      gender: person.gender,
      nationality: person.nationality,
      ethnicity: person.ethnicity,
      religious_affiliation: person.religiousAffiliation,
      note: person.note,
    })

    const typeIds = await saveEventTypes(
      transaction,
      person.eventsToCreate.map(({ type }) => type)
    )
    const links = [...person.eventsToConnect]
    for (const {
      date,
      name,
      note,
      place,
      role,
      type,
    } of person.eventsToCreate) {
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
  })
}