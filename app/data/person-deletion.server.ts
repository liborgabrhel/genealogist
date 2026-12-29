import {
  and,
  type AnyTable,
  type Database,
  eq,
  getTableName,
  inList,
  isNull,
  ne,
  or,
  type Predicate,
} from "remix/data-table"

import { compareDateSpans } from "../utils/partial-date.ts"
import { type RelationshipType } from "../utils/public/relationship-types.ts"
import { fromSpanColumns } from "./date-columns.ts"
import {
  findKeptChange,
  isKept,
  keepChange,
  readKey,
  toJson,
} from "./kept-changes.server.ts"
import {
  events,
  eventTypes,
  keptChanges,
  keptRows,
  personDocuments,
  personEvents,
  personPhotos,
  personProfessions,
  personResidences,
  persons,
  type PersonRow,
  type RelationshipRow,
  relationships,
} from "./tables.ts"
import { type LeftOutRow, undoChange } from "./undo-change.server.ts"

/*
 * Deleting a person and bringing them back. With the person go their relationships and the events that
 * nobody else is linked to, because without them it would say of nobody what happened.
 * Everything else stays and only loses the link (log 0012).
 */

export type PersonName = Pick<PersonRow, "first_name" | "last_name">

/** What the deletion takes with the person, and what it leaves in the archive. */
export type DeletionSummary = {
  /** The other side of every relationship, and what they are to the person. */
  relationships: (PersonName & { type: RelationshipType })[]
  /** The names of their types, in the order the events happened. */
  deletedEvents: string[]
  keptEvents: string[]
  photos: number
  documents: number
}

export type Deletion = { changeId: string; person: PersonName }

export type Restoration = {
  person: PersonName & { id: string }
  /** To those who were deleted since. */
  missingRelationships: number
  missingRelatives: PersonName[]
  /** How many more there are, whose deletion is final by now, and their name with it. */
  unnamedRelatives: number
  /**
   * What the relatives were to the person and are not any more, because of what was written since: a
   * parent or a child would make somebody their own ancestor, a partner is one in another way by now.
   */
  clashingRelatives: (PersonName & { id: string; type: RelationshipType })[]
  /** Links to events, photos and other records, most often because the record was deleted since. */
  missingLinks: number
  /** Whether some of them would give the person a second birth or death, so the event is still there. */
  hasClashingLinks: boolean
}

const LINKS: AnyTable[] = [
  personEvents,
  personPhotos,
  personDocuments,
  personProfessions,
  personResidences,
]

/** Reads what the question before the deletion says (12d). */
export async function summarizeDeletion(
  database: Database,
  personId: string
): Promise<DeletionSummary> {
  const ownedEventIds = await listEventsOfNobodyElse(database, personId)
  const eventRows = await database
    .query(personEvents)
    .join(events, eq(personEvents.event_id, events.id))
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where({ person_id: personId })
    .select({
      id: events.id,
      typeName: eventTypes.name,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
    })
    .all()
  const listTypes = (isDeleted: boolean) =>
    eventRows
      .filter(({ id }) => ownedEventIds.includes(id) === isDeleted)
      .toSorted((first, second) =>
        compareDateSpans(fromSpanColumns(first), fromSpanColumns(second))
      )
      .map(({ typeName }) => typeName)
  const count = (table: AnyTable) =>
    database.query(table).where({ person_id: personId }).count()
  return {
    // Each has a row from either side, and one of them points at the person.
    relationships: await database
      .query(relationships)
      .join(persons, eq(relationships.source_person_id, persons.id))
      .where({ target_person_id: personId })
      .select({
        first_name: persons.first_name,
        last_name: persons.last_name,
        type: relationships.type,
      })
      .all(),
    deletedEvents: listTypes(true),
    keptEvents: listTypes(false),
    photos: await count(personPhotos),
    documents: await count(personDocuments),
  }
}

/**
 * Deletes the person so that they can be brought back. Asked twice, it answers with the first
 * deletion; `null` is a person the archive does not know.
 */
export async function deletePerson(
  transaction: Database,
  personId: string
): Promise<Deletion | null> {
  const person = await transaction.find(persons, personId)
  if (person === null) return findDeletion(transaction, personId)

  const ownedEventIds = await listEventsOfNobodyElse(transaction, personId)
  const change = await keepChange(transaction, "person-deletion")
  for (const table of LINKS) {
    const links = await transaction
      .query(table)
      .where({ person_id: personId })
      .all()
    await change.remove(table, links)
  }
  await change.remove(
    events,
    await transaction.query(events).where(inList("id", ownedEventIds)).all()
  )
  await change.remove(
    relationships,
    await transaction
      .query(relationships)
      .where(
        or(eq("source_person_id", personId), eq("target_person_id", personId))
      )
      .all()
  )
  await change.remove(persons, [person])
  return { changeId: change.id, person }
}

/** Brings the person back, or answers `null` when it is too late for it. */
export async function restorePerson(
  transaction: Database,
  changeId: string
): Promise<Restoration | null> {
  const change = await findKeptChange(transaction, changeId, "person-deletion")
  if (change === null) return null

  const leftOut = await undoChange(transaction, change)
  const [deleted] = await findDeletedPersons(
    transaction,
    eq("change_id", changeId)
  )
  const person = await transaction.find(persons, deleted!.id)
  if (person === null) {
    // They were brought back and deleted again, which is another change.
    const latest = await findDeletion(transaction, deleted!.id)
    return latest && restorePerson(transaction, latest.changeId)
  }

  // Each has two rows, and the person is the target of one.
  const listMissing = (wanted: LeftOutRow["outcome"]) =>
    leftOut
      .filter(({ outcome, table }) => {
        return table === relationships && outcome === wanted
      })
      .map(({ earlier }) => earlier as RelationshipRow)
      .filter(({ target_person_id }) => target_person_id === person.id)
  const missing = listMissing("waiting")
  const missingIds = [
    ...new Set(missing.map(({ source_person_id }) => source_person_id)),
  ]
  const missingRelatives = await findDeletedPeople(transaction, missingIds)
  const clashing = listMissing("replaced")
  const clashingPeople = await transaction
    .query(persons)
    .where(
      inList(
        "id",
        clashing.map(({ source_person_id }) => source_person_id)
      )
    )
    .all()
  const links = leftOut.filter(({ table }) => LINKS.includes(table))
  return {
    person,
    missingRelationships: missing.length,
    missingRelatives,
    unnamedRelatives: missingIds.length - missingRelatives.length,
    clashingRelatives: clashing.flatMap(({ source_person_id, type }) =>
      clashingPeople
        .filter(({ id }) => id === source_person_id)
        .map((relative) => ({ ...relative, type }))
    ),
    missingLinks: links.length,
    hasClashingLinks: links.some(({ outcome }) => outcome === "replaced"),
  }
}

/** Those of the people who are not in the archive and can still come back, as they were. */
export function findDeletedPeople(
  database: Database,
  ids: string[]
): Promise<PersonRow[]> {
  return findDeletedPersons(database, inList("row_key", ids.map(toPersonKey)))
}

/** The ids of the person's events that nobody else is linked to in any way. */
async function listEventsOfNobodyElse(
  database: Database,
  personId: string
): Promise<string[]> {
  const links = await database
    .query(personEvents)
    .where({ person_id: personId })
    .all()
  const eventIds = links.map(({ event_id }) => event_id)
  const others = await database
    .query(personEvents)
    .where(and(inList("event_id", eventIds), ne("person_id", personId)))
    .all()
  const shared = new Set(others.map(({ event_id }) => event_id))
  return eventIds.filter((id) => !shared.has(id))
}

/** The deletion of a person who is not back yet. */
async function findDeletion(
  database: Database,
  personId: string
): Promise<Deletion | null> {
  const [person] = await findDeletedPersons(
    database,
    and(eq("row_key", toPersonKey(personId)), isNull("undone_at"))
  )
  return person === undefined ? null : { changeId: person.change_id, person }
}

/** Those whose deletion can still be taken back, or was; each as they were when deleted last. */
async function findDeletedPersons(
  database: Database,
  where: Predicate<"change_id" | "row_key" | "undone_at">
) {
  const rows = await database
    .query(keptRows)
    .join(keptChanges, eq(keptRows.change_id, keptChanges.id))
    .where(
      and(
        await isKept(database),
        eq("kind", "person-deletion"),
        eq("table_name", getTableName(persons)),
        where
      )
    )
    .select({ change_id: keptRows.change_id, earlier: keptRows.earlier })
    .orderBy(keptChanges.created_at)
    .all()
  const found = rows.map(({ change_id, earlier }) => ({
    ...(JSON.parse(earlier) as PersonRow),
    change_id,
  }))
  return [...new Map(found.map((person) => [person.id, person])).values()]
}

function toPersonKey(id: string): string {
  return toJson(readKey(persons, { id }))
}