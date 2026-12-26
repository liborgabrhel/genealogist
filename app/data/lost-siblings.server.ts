import { type Database } from "remix/data-table"

import {
  findRelatives,
  type Relative,
  type StoredRelationship,
} from "./relationships.server.ts"

/** The siblings somebody has only through a parent. */
export type LostSiblings = { childId: string; siblings: Relative[] }

/**
 * Finds the siblings who would be none without the relationship: nobody wrote them down, and they share
 * no other parent. `null` when there are none, as with any relationship but one of a parent and a child.
 */
export async function findLostSiblings(
  database: Database,
  { personId, relativeId, type }: StoredRelationship
): Promise<LostSiblings | null> {
  if (type !== "parent" && type !== "child") return null
  const [childId, parentId] =
    type === "parent" ? [personId, relativeId] : [relativeId, personId]
  const relatives = (await findRelatives(database, [childId])).get(childId)!
  const siblings = relatives.siblings.filter(
    ({ relationshipId, sharedParentIds }) =>
      relationshipId === null && sharedParentIds.every((id) => id === parentId)
  )
  return siblings.length === 0 ? null : { childId, siblings }
}