import {
  and,
  type Database,
  eq,
  getTableName,
  gt,
  inList,
} from "remix/data-table"

import { INVERSE_TYPES } from "../utils/public/relationship-types.ts"
import { isKept, readLimit } from "./kept-changes.server.ts"
import { findLine, PARTNER_TYPES } from "./relationship-refusal.server.ts"
import {
  type KeptChangeRow,
  keptChanges,
  keptRows,
  persons,
  type RelationshipRow,
  relationships,
} from "./tables.ts"

/*
 * What a relationship that is being brought back may run into. The archive went on without it, so by
 * now somebody could become their own ancestor by it, or two persons could be partners twice.
 */

/** A row that has just been put back, and the change that had deleted it. */
export type PutBackRelationship = { changeId: string; id: string }

/**
 * Takes away again, from both sides, what cannot be there beside what has come since, and returns the ids
 * of these rows. All of one change that lie on one circle go, because the archive cannot tell which of
 * them is wrong. The changes are judged in the order they are given in, so what waited since an earlier
 * one gives way to what the first one puts back.
 *
 * What clashed in the archive before the deletion clashes in it again: the database allows it, and
 * bringing something back is no place to correct it.
 */
export async function takeAwayClashes(
  transaction: Database,
  putBack: PutBackRelationship[]
): Promise<string[]> {
  if (putBack.length === 0) return []
  const changeOf = new Map(putBack.map(({ changeId, id }) => [id, changeId]))
  const rows = await transaction.query(relationships).all()
  const changeIds = [...new Set(changeOf.values())]
  const { moments, wasThere } = await readHistory(transaction, changeIds)

  let links = rows.filter(({ id }) => !changeOf.has(id))
  const clashingIds: string[] = []
  for (const changeId of changeIds) {
    const own = rows.filter(({ id }) => changeOf.get(id) === changeId)
    const all = [...links, ...own]
    const clashedBefore = (row: RelationshipRow) =>
      moments.some(
        (moment) =>
          wasThere(row, moment) &&
          isClashing(
            row,
            all.filter((link) => wasThere(link, moment))
          )
      )
    const clashing = own.filter(
      (row) => isClashing(row, all) && !clashedBefore(row)
    )
    // The two rows of one relationship may have been written a moment apart.
    const isTakenAway = (row: RelationshipRow) =>
      clashing.some((other) => other === row || isOtherSide(other, row))
    clashingIds.push(...own.filter(isTakenAway).map(({ id }) => id))
    links = all.filter((row) => !isTakenAway(row))
  }

  await transaction
    .query(relationships)
    .where(inList("id", clashingIds))
    .delete()
  return clashingIds
}

/** Whether somebody is their own ancestor by the relationship, or the two are partners in another way too. */
function isClashing(row: RelationshipRow, links: RelationshipRow[]): boolean {
  const { source_person_id: sourceId, target_person_id: targetId, type } = row
  if (PARTNER_TYPES.includes(type)) {
    return links.some(
      (link) =>
        link.source_person_id === sourceId &&
        link.target_person_id === targetId &&
        link.type !== type &&
        PARTNER_TYPES.includes(link.type)
    )
  }
  if (type !== "parent" && type !== "child") return false
  const [parentId, childId] =
    type === "parent" ? [sourceId, targetId] : [targetId, sourceId]
  const descendants = findLine(
    childId,
    links
      .filter((link) => link.type === "parent")
      .map((link) => [link.source_person_id, link.target_person_id])
  )
  return descendants.has(parentId)
}

function isOtherSide(row: RelationshipRow, other: RelationshipRow): boolean {
  return (
    row.source_person_id === other.target_person_id &&
    row.target_person_id === other.source_person_id &&
    INVERSE_TYPES[row.type] === other.type
  )
}

/** The moments of the changes that can still be judged, and what was in the archive at each of them. */
async function readHistory(database: Database, changeIds: string[]) {
  const kept = await database
    .query(keptRows)
    .join(keptChanges, eq(keptRows.change_id, keptChanges.id))
    .where(
      and(
        await isKept(database),
        inList("table_name", [relationships, persons].map(getTableName))
      )
    )
    .select({
      changeId: keptChanges.id,
      from: keptChanges.created_at,
      until: keptChanges.undone_at,
      key: keptRows.row_key,
    })
    .all()
  const absences = Map.groupBy(
    kept,
    ({ key }) => (JSON.parse(key) as { id: string }).id
  )
  // Of an older moment nobody knows any more what was away at it.
  const moments = await database
    .query(keptChanges)
    .where(and(inList("id", changeIds), gt("created_at", readLimit())))
    .all()

  /**
   * A row that says when it was written may have been away since then, by itself or with a person it
   * belongs to. What was written or came back in the same moment counts as newer, because a circle is
   * worse than a relationship to be written again.
   */
  const wasThere = (row: RelationshipRow, moment: KeptChangeRow) =>
    row.updated_at < moment.created_at &&
    [row.id, row.source_person_id, row.target_person_id]
      .flatMap((id) => absences.get(id) ?? [])
      .every(
        ({ changeId, from, until }) =>
          changeId === moment.id ||
          from > moment.created_at ||
          (until !== null && until < moment.created_at)
      )
  return { moments, wasThere }
}