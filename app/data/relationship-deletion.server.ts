import {
  and,
  type Database,
  eq,
  getTableName,
  inList,
  isNull,
  type Predicate,
} from "remix/data-table"

import { type RelationshipType } from "../utils/public/relationship-types.ts"
import { runTransaction } from "./database.server.ts"
import {
  findKeptChange,
  isKept,
  keepChange,
  readKey,
  toJson,
} from "./kept-changes.server.ts"
import { findDeletedPeople } from "./person-deletion.server.ts"
import { PARTNER_TYPES } from "./relationship-refusal.server.ts"
import {
  findRelationship,
  findRelationshipRows,
} from "./relationships.server.ts"
import {
  keptChanges,
  keptRows,
  persons,
  type PersonRow,
  type RelationshipRow,
  relationships,
} from "./tables.ts"
import { undoChange } from "./undo-change.server.ts"

/*
 * Deleting a relationship and bringing it back. Nobody of the two is deleted with it, only the siblings
 * who come from a parent are no siblings without the parent.
 */

/** A relationship as the side of the person had it. */
export type DeletedRelationship = {
  /** The id of the row that says so, which it has again once it is back. */
  id: string
  note: string | null
  personId: string
  relativeId: string
  /** What the relative was to the person. */
  type: RelationshipType
}

export type RelationshipDeletion = DeletedRelationship & { changeId: string }

export type RelationshipRestoration = DeletedRelationship & {
  /**
   * `waiting` comes back with the one of the two who is not in the archive, and `written-again` is there
   * already. The last two are refused because of what was written since, and can be tried again.
   */
  outcome:
    | "returned"
    | "waiting"
    | "written-again"
    | "other-partnership"
    | "circle"
  /** What the relative is to the person instead, which is in the way of `other-partnership`. */
  otherType?: RelationshipType
  /** Those of the two whose names are still known, by their id. */
  people: Map<string, PersonRow>
  /** Who of the two is not in the archive. */
  missingIds: string[]
}

/**
 * Deletes the relationship from both sides so that it can be brought back. Asked twice, it answers with
 * the first deletion; `null` is a relationship the archive does not know.
 */
export async function deleteRelationship(
  transaction: Database,
  relationshipId: string
): Promise<RelationshipDeletion | null> {
  const relationship = await findRelationship(transaction, relationshipId)
  if (relationship === null) return findDeletion(transaction, relationshipId)

  const { id, note, personId, relativeId, type } = relationship
  const change = await keepChange(transaction, "relationship-deletion")
  // The side of the person is first, and is the one the deletion is told by.
  const rows = await findRelationshipRows(transaction, relationship)
  await change.remove(relationships, rows)
  return { changeId: change.id, id, note, personId, relativeId, type }
}

/**
 * Brings the relationship back, or answers `null` when it is too late for it. One that is refused stays
 * deleted and can still be brought back, with its note.
 */
export async function restoreRelationship(
  database: Database,
  changeId: string
): Promise<RelationshipRestoration | null> {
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
  restoration: RelationshipRestoration

  constructor(restoration: RelationshipRestoration) {
    super()
    this.restoration = restoration
  }
}

async function restore(
  transaction: Database,
  changeId: string
): Promise<RelationshipRestoration | null> {
  const change = await findKeptChange(
    transaction,
    changeId,
    "relationship-deletion"
  )
  if (change === null) return null

  const leftOut = await undoChange(transaction, change)
  const [row] = await findDeletedRows(transaction, eq("change_id", changeId))
  const relationship = toDeleted(row!)
  const { personId, relativeId, type } = relationship
  const ids = [personId, relativeId]
  const present = await transaction
    .query(persons)
    .where(inList("id", ids))
    .all()
  const missingIds = ids.filter((id) => !present.some((each) => each.id === id))
  const deleted = await findDeletedPeople(transaction, missingIds)
  const answer = {
    ...relationship,
    missingIds,
    people: new Map([...deleted, ...present].map((each) => [each.id, each])),
  }

  const returned = await transaction.find(relationships, row!.id)
  if (returned !== null) {
    // It may have been corrected since it came back.
    return { ...answer, ...toDeleted(returned), outcome: "returned" }
  }
  if (leftOut.length === 0) {
    // It was brought back and deleted again, which is another change.
    const latest = await findDeletion(transaction, row!.id)
    if (latest !== null) return restore(transaction, latest.changeId)
  }
  if (missingIds.length > 0) return { ...answer, outcome: "waiting" }
  const again = await transaction.findOne(relationships, {
    where: { source_person_id: relativeId, target_person_id: personId, type },
  })
  if (again !== null) return { ...answer, outcome: "written-again" }
  // What was given up when the change was taken back is not tried again.
  if (leftOut.length === 0 || change.undone_at !== null) return null
  if (!PARTNER_TYPES.includes(type)) {
    throw new RestorationRefused({ ...answer, outcome: "circle" })
  }
  const other = await transaction
    .query(relationships)
    .where({ source_person_id: relativeId, target_person_id: personId })
    .where(inList("type", PARTNER_TYPES))
    .first()
  throw new RestorationRefused({
    ...answer,
    otherType: other?.type,
    outcome: "other-partnership",
  })
}

/** The id the deleted relationship has once it is back, or `null` when it is too late for it. */
export async function findDeletedId(
  database: Database,
  changeId: string
): Promise<string | null> {
  const [row] = await findDeletedRows(database, eq("change_id", changeId))
  return row?.id ?? null
}

/** The deletion of a relationship that is not back yet, from the side of the row it is asked by. */
async function findDeletion(
  database: Database,
  relationshipId: string
): Promise<RelationshipDeletion | null> {
  const key = toJson(readKey(relationships, { id: relationshipId }))
  const [row] = await findDeletedRows(
    database,
    and(eq("row_key", key), isNull("undone_at"))
  )
  return row === undefined
    ? null
    : { ...toDeleted(row), changeId: row.changeId }
}

async function findDeletedRows(
  database: Database,
  where: Predicate<"change_id" | "row_key" | "undone_at">
): Promise<(RelationshipRow & { changeId: string })[]> {
  const rows = await database
    .query(keptRows)
    .join(keptChanges, eq(keptRows.change_id, keptChanges.id))
    .where(
      and(
        await isKept(database),
        eq("kind", "relationship-deletion"),
        eq("table_name", getTableName(relationships)),
        where
      )
    )
    .select({ changeId: keptRows.change_id, earlier: keptRows.earlier })
    .orderBy(keptRows.position)
    .all()
  return rows.map(({ changeId, earlier }) => ({
    ...(JSON.parse(earlier) as RelationshipRow),
    changeId,
  }))
}

const toDeleted = (row: RelationshipRow): DeletedRelationship => ({
  id: row.id,
  note: row.note,
  personId: row.target_person_id,
  relativeId: row.source_person_id,
  type: row.type,
})