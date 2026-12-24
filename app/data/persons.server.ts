import { type Database, inList } from "remix/data-table"

import { runTransaction } from "./database.server.ts"
import { newRow } from "./new-row.ts"
import {
  events,
  type EventRow,
  personEvents,
  persons,
  type PersonRow,
} from "./tables.ts"

export type PersonListItem = Pick<PersonRow, "id" | "first_name" | "last_name">

export type EventListItem = Pick<EventRow, "id" | "name" | "date">

export type NewEvent = {
  name: string
  type: string
  date: string | null
  place: string | null
  note: string | null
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
  eventsToConnect: string[]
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

export function listEvents(database: Database): Promise<EventListItem[]> {
  return database.query(events).select("id", "name", "date").all()
}

/** Which of the ids name no event, e.g. one deleted since the form was opened. */
export async function findMissingEvents(
  database: Database,
  ids: string[]
): Promise<string[]> {
  if (ids.length === 0) return []
  const found = await database
    .query(events)
    .select("id")
    .where(inList("id", ids))
    .all()
  return ids.filter((id) => !found.some((event) => event.id === id))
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

    const newEvents = person.eventsToCreate.map((event) => ({
      ...newRow(),
      ...event,
    }))
    if (newEvents.length > 0) await transaction.createMany(events, newEvents)

    const eventIds = [
      ...newEvents.map((event) => event.id),
      ...person.eventsToConnect,
    ]
    if (eventIds.length > 0) {
      await transaction.createMany(
        personEvents,
        eventIds.map((id) => ({ person_id: personRow.id, event_id: id }))
      )
    }
  })
}