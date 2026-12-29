import {
  and,
  type Database,
  eq,
  getTableName,
  inList,
  isNull,
  notNull,
} from "remix/data-table"

import { writePersonName } from "../utils/public/person-name.ts"
import { runTransaction } from "./database.server.ts"
import { type EventTypeKey } from "./event-columns.ts"
import { findWithoutDeath } from "./event-correction.server.ts"
import { type EventSummary, findEventSummary } from "./event-summary.server.ts"
import {
  findKeptChange,
  isKept,
  keepChange,
  readKey,
  toJson,
} from "./kept-changes.server.ts"
import { type LifeEventKey } from "./life-events.server.ts"
import { findDeletedPeople } from "./person-deletion.server.ts"
import { findLives } from "./person-lives.server.ts"
import { compareNames } from "./person-order.ts"
import {
  type EventRow,
  events,
  eventTypes,
  type KeptChangeRow,
  keptChanges,
  keptRows,
  type PersonEventRow,
  personEvents,
  persons,
  type PersonRow,
} from "./tables.ts"
import { undoChange } from "./undo-change.server.ts"

/*
 * Deleting an event and bringing it back. Nobody linked to it is deleted with it, but it leaves the
 * timelines of all of them at once, and with it the birth or the death of whoever had it for their own.
 */

type NamedPerson = { id: string; name: string }

export type EventDeletion = {
  changeId: string
  /** What the event was, with those of its owners who are in the archive. */
  event: Pick<EventSummary, "name" | "owners" | "typeName">
  /** Whoever has lost their death by it and is not marked as living. */
  withoutDeath: NamedPerson[]
}

export type EventRestoration = {
  eventId: string
  /** Those it was linked to who are in the archive, first those whose it was. */
  linkedIds: string[]
} & (
  | {
      outcome: "returned"
      event: EventSummary
      /** Those it was linked to who are not in the archive. Of some, nobody knows the name any more. */
      missing: { count: number; names: string[] }
    }
  /** None of those it was linked to is in the archive. */
  | { outcome: "nobody" }
  /** What was written since is in the way. It can be corrected, and the event tried again. */
  | {
      outcome: "refused"
      /** Whether the event was a birth or a death. */
      key: LifeEventKey
      /** Who is marked as living by now. */
      living: string[]
      /** Who has another one by now. */
      repeated: string[]
    }
)

/**
 * Deletes the event so that it can be brought back. Asked twice, it answers with the first deletion;
 * `null` is an event the archive does not know.
 */
export async function deleteEvent(
  transaction: Database,
  eventId: string
): Promise<EventDeletion | null> {
  const event = await transaction.find(events, eventId)
  let changeId: string | null
  if (event === null) {
    changeId = await findDeletionId(transaction, eventId)
    if (changeId === null) return null
  } else {
    const change = await keepChange(transaction, "event-deletion")
    const links = await transaction
      .query(personEvents)
      .where({ event_id: eventId })
      .all()
    await change.remove(personEvents, links)
    await change.remove(events, [event])
    changeId = change.id
  }

  const { links, name, type } = await readDeleted(transaction, changeId)
  const owners = await findLinked(
    transaction,
    links.filter(({ role }) => role === "own")
  )
  const withoutDeathIds =
    type.key === "death"
      ? await findWithoutDeath(
          transaction,
          owners.map(({ id }) => id)
        )
      : []
  return {
    changeId,
    event: { name, owners, typeName: type.name },
    withoutDeath: owners.filter(({ id }) => withoutDeathIds.includes(id)),
  }
}

/**
 * Brings the event back with everybody it was linked to, in their roles, or answers `null` when it is
 * too late for it. One that is refused stays deleted and can still be brought back.
 */
export async function restoreEvent(
  database: Database,
  changeId: string
): Promise<EventRestoration | null> {
  try {
    return await runTransaction(database, (transaction) =>
      restore(transaction, changeId)
    )
  } catch (error) {
    if (error instanceof RestorationRefused) return error.restoration
    throw error
  }
}

/** Only an error makes a transaction take back what it wrote. */
class RestorationRefused extends Error {
  restoration: EventRestoration

  constructor(restoration: EventRestoration) {
    super()
    this.restoration = restoration
  }
}

async function restore(
  transaction: Database,
  changeId: string
): Promise<EventRestoration | null> {
  const change = await findKeptChange(transaction, changeId, "event-deletion")
  if (change === null) return null

  const deleted = await readDeleted(transaction, changeId)
  const { id: eventId, type } = deleted
  const waiting = await listWaitingLinks(transaction, eventId)
  const linked = await findLinked(transaction, [...deleted.links, ...waiting])
  const answer = { eventId, linkedIds: linked.map(({ id }) => id) }
  if (change.undone_at === null) {
    const clashes = await findClashes(transaction, change, type.key, {
      deleted: deleted.links,
      waiting,
    })
    if (clashes !== null) return { ...answer, ...clashes, outcome: "refused" }
  }

  const leftOut = await undoChange(transaction, change)
  const event = await findEventSummary(transaction, eventId)
  if (event === undefined) {
    // It was brought back and deleted again, which is another change.
    const latestId = await findDeletionId(transaction, eventId)
    return latestId === null ? null : restore(transaction, latestId)
  }
  const isLinked = await transaction
    .query(personEvents)
    .where({ event_id: eventId })
    .exists()
  // One that had nobody comes back as it was.
  if (!isLinked && deleted.links.length > 0) {
    throw new RestorationRefused({ ...answer, outcome: "nobody" })
  }

  const missingIds = leftOut
    .filter(
      ({ outcome, table }) => table === personEvents && outcome === "waiting"
    )
    .map(({ earlier }) => (earlier as PersonEventRow).person_id)
  const missing = await findDeletedPeople(transaction, missingIds)
  return {
    ...answer,
    event,
    missing: {
      count: missingIds.length,
      names: missing.toSorted(compareNames).map(nameOf),
    },
    outcome: "returned",
  }
}

/** The event of a deletion, which can be brought back, or `null` when it is too late for it. */
export async function findDeletedEventId(
  database: Database,
  changeId: string
): Promise<string | null> {
  const change = await findKeptChange(database, changeId, "event-deletion")
  return change && (await readDeleted(database, changeId)).id
}

/** Whom a birth or a death cannot come back to: they would have two, or be marked as living beside it. */
async function findClashes(
  transaction: Database,
  { created_at }: KeptChangeRow,
  key: EventTypeKey | null,
  { deleted, waiting }: Record<"deleted" | "waiting", PersonEventRow[]>
): Promise<{
  key: LifeEventKey
  living: string[]
  repeated: string[]
} | null> {
  if (key !== "birth" && key !== "death") return null
  const owners = await findPeople(
    transaction,
    [...deleted, ...waiting]
      .filter(({ role }) => role === "own")
      .map(({ person_id }) => person_id)
  )
  const lives = await findLives(
    transaction,
    owners.map(({ id }) => id)
  )
  const repeated = owners.filter(({ id }) => lives.get(id)![key] !== null)
  const living = owners.filter(
    (person) =>
      key === "death" &&
      !repeated.includes(person) &&
      person.is_alive &&
      // The mark may have stood beside the death before, and then it is not what is in the way. A link
      // that waits is given up for good beside any mark, so whoever it is about is always asked for.
      (person.updated_at >= created_at ||
        waiting.some(({ person_id }) => person_id === person.id))
  )
  if (repeated.length + living.length === 0) return null
  return { key, living: living.map(nameOf), repeated: repeated.map(nameOf) }
}

/** The event of a deletion as it was, with its links. */
async function readDeleted(database: Database, changeId: string) {
  const rows = await database
    .query(keptRows)
    .where({ change_id: changeId })
    .orderBy("position")
    .all()
  const read = <Row>(table: typeof events | typeof personEvents) =>
    rows
      .filter(({ table_name }) => table_name === getTableName(table))
      .map(({ earlier }) => JSON.parse(earlier) as Row)
  const [event] = read<EventRow>(events)
  const { id, name, type_id } = event!
  return {
    id,
    links: read<PersonEventRow>(personEvents),
    name,
    type: (await database.find(eventTypes, type_id))!,
  }
}

/** The links to the event that wait for it, of those who were deleted before it and are back by now. */
async function listWaitingLinks(
  database: Database,
  eventId: string
): Promise<PersonEventRow[]> {
  const rows = await database
    .query(keptRows)
    .join(keptChanges, eq(keptRows.change_id, keptChanges.id))
    .where(
      and(
        await isKept(database),
        eq("table_name", getTableName(personEvents)),
        eq("outcome", "waiting"),
        notNull("undone_at")
      )
    )
    .select({ earlier: keptRows.earlier })
    .all()
  return rows
    .map(({ earlier }) => JSON.parse(earlier) as PersonEventRow)
    .filter(({ event_id }) => event_id === eventId)
}

/** The deletion of an event that is not back yet. */
async function findDeletionId(
  database: Database,
  eventId: string
): Promise<string | null> {
  const [row] = await database
    .query(keptRows)
    .join(keptChanges, eq(keptRows.change_id, keptChanges.id))
    .where(
      and(
        await isKept(database),
        eq("kind", "event-deletion"),
        eq("table_name", getTableName(events)),
        eq("row_key", toJson(readKey(events, { id: eventId }))),
        isNull("undone_at")
      )
    )
    .select({ changeId: keptRows.change_id })
    .all()
  return row?.changeId ?? null
}

/** Those of the links who are in the archive, first those whose the event was. */
async function findLinked(
  database: Database,
  links: PersonEventRow[]
): Promise<NamedPerson[]> {
  const people = await findPeople(
    database,
    links.map(({ person_id }) => person_id)
  )
  return (["own", "related", null] as const).flatMap((role) =>
    people
      .filter(({ id }) =>
        links.some((link) => link.person_id === id && link.role === role)
      )
      .map((person) => ({ id: person.id, name: nameOf(person) }))
  )
}

async function findPeople(
  database: Database,
  ids: string[]
): Promise<PersonRow[]> {
  const people = await database
    .query(persons)
    .where(inList("id", ids))
    .orderBy("id")
    .all()
  return people.sort(compareNames)
}

const nameOf = ({
  first_name,
  last_name,
}: Pick<PersonRow, "first_name" | "last_name">) =>
  writePersonName(first_name, last_name)