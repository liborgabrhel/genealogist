import { and, type Database, eq, inList } from "remix/data-table"

import { type DateSpan } from "../utils/public/date-text.ts"
import { writePersonName } from "../utils/public/person-name.ts"
import {
  endAnswerByDate,
  fromSpanColumns,
  toSpanColumns,
} from "./date-columns.ts"
import { type EventRole } from "./event-columns.ts"
import { newRow } from "./new-row.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

/*
 * The birth and the death of a person as their form writes them. Each is an event like any other, so
 * it may be somebody else's too, or hold what the form does not show (log 0009).
 */

export const LIFE_EVENT_KEYS = ["birth", "death"] as const

export type LifeEventKey = (typeof LIFE_EVENT_KEYS)[number]

type LifeEventFacts = { date: DateSpan; place: string | null }

export type RecordedLifeEvent = LifeEventFacts & {
  id: string
  name: string | null
  hasNote: boolean
  /** The others whose own event it is. */
  coOwners: { id: string; name: string }[]
  /** The others linked to it from before the roles, so it may be theirs (log 0008). */
  unplaced: { id: string; name: string }[]
  hasRelated: boolean
}

export type RecordedLifeEvents = Record<LifeEventKey, RecordedLifeEvent | null>

/**
 * What the form changes. A part that is left out stays as the archive has it, and `null` is a field
 * somebody emptied, which a date they wrote as unknown is not.
 */
export type LifeEventChange = { date?: DateSpan | null; place?: string | null }

const UNKNOWN_DATE: DateSpan = { start: { precision: "unknown" }, end: null }

/** The person's own birth and death with all that hangs on them. */
export async function findLifeEvents(
  database: Database,
  personId: string
): Promise<RecordedLifeEvents> {
  const rows = await database
    .query(personEvents)
    .join(events, eq(personEvents.event_id, events.id))
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(
      and(
        eq(personEvents.person_id, personId),
        eq(personEvents.role, "own"),
        inList(eventTypes.key, [...LIFE_EVENT_KEYS])
      )
    )
    .select({
      id: events.id,
      key: eventTypes.key,
      name: events.name,
      description: events.description,
      note: events.note,
      place: events.place,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
    })
    .all()

  const found: RecordedLifeEvents = { birth: null, death: null }
  for (const row of rows) {
    const links = await database
      .query(personEvents)
      .join(persons, eq(personEvents.person_id, persons.id))
      .where(eq(personEvents.event_id, row.id))
      .select({
        id: persons.id,
        firstName: persons.first_name,
        lastName: persons.last_name,
        role: personEvents.role,
      })
      .orderBy(persons.last_name)
      .orderBy(persons.first_name)
      .all()
    const others = links.filter(({ id }) => id !== personId)
    const roles = await findPersonRoles(
      database,
      others.map(({ id }) => id)
    )
    const pick = (role: EventRole | null) =>
      others
        .filter((other) => other.role === role)
        .map(({ firstName, id, lastName }) => ({
          id,
          name: writePersonName(firstName, lastName, roles.get(id)),
        }))
    found[row.key as LifeEventKey] = {
      id: row.id,
      name: row.name,
      hasNote: row.note !== null || row.description !== null,
      date: fromSpanColumns(row),
      place: row.place,
      coOwners: pick("own"),
      unplaced: pick(null),
      hasRelated: others.some(({ role }) => role === "related"),
    }
  }
  return found
}

/** The event as the form leaves it, or `null` when both of its fields are empty. */
export function applyChange(
  recorded: LifeEventFacts | null,
  change: LifeEventChange
): LifeEventFacts | null {
  const { date = null, place = null } = { ...recorded, ...change }
  if (date === null && place === null) return null
  return { date: date ?? UNKNOWN_DATE, place }
}

/**
 * Writes what the form changed. An event that is somebody else's too is corrected for all of them,
 * and emptied only for this person, who loses the link to it.
 */
export async function saveLifeEvent(
  transaction: Database,
  personId: string,
  key: LifeEventKey,
  recorded: RecordedLifeEvent | null,
  change: LifeEventChange
): Promise<void> {
  if (change.date === undefined && change.place === undefined) return
  const facts = applyChange(recorded, change)

  if (recorded === null) {
    if (facts !== null) await createLifeEvent(transaction, personId, key, facts)
    return
  }
  if (facts === null) {
    if (isShared(recorded)) return unlink(transaction, personId, recorded)
    const { hasNote, hasRelated, name } = recorded
    if (!hasNote && !hasRelated && name === null) {
      await transaction.delete(events, recorded.id)
      return
    }
  }
  const { date = UNKNOWN_DATE } = facts ?? {}
  await transaction.update(events, recorded.id, {
    ...(change.date !== undefined && {
      ...toSpanColumns(date),
      ...endAnswerByDate(date),
    }),
    ...(change.place !== undefined && { place: change.place }),
    updated_at: new Date().toISOString(),
  })
}

/** Takes the death from a person who is alive after all. One that is nobody else's is deleted whole. */
export async function removeDeath(
  transaction: Database,
  personId: string,
  death: RecordedLifeEvent
): Promise<void> {
  if (isShared(death)) return unlink(transaction, personId, death)
  await transaction.delete(events, death.id)
}

/** Whether it is, or may be, the event of somebody else, who must not lose it. */
export function isShared({ coOwners, unplaced }: RecordedLifeEvent): boolean {
  return coOwners.length > 0 || unplaced.length > 0
}

async function createLifeEvent(
  transaction: Database,
  personId: string,
  key: LifeEventKey,
  { date, place }: LifeEventFacts
): Promise<void> {
  const type = await transaction.findOne(eventTypes, { where: { key } })
  const row = newRow()
  await transaction.create(events, {
    ...row,
    name: null,
    type_id: type!.id,
    ...toSpanColumns(date),
    place,
    note: null,
  })
  await transaction.create(personEvents, {
    person_id: personId,
    event_id: row.id,
    role: "own",
  })
}

async function unlink(
  transaction: Database,
  personId: string,
  { id }: RecordedLifeEvent
): Promise<void> {
  await transaction.delete(personEvents, {
    person_id: personId,
    event_id: id,
  })
}