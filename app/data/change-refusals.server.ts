import { type Database } from "remix/data-table"

import {
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../utils/public/relationship-types.ts"
import { readKin, type Refusal, refuse } from "./relationship-refusal.server.ts"
import { type StoredRelationship } from "./relationships.server.ts"

/**
 * Finds what the relationship cannot be changed to, with the reason. What it is now is never among
 * them, even in an archive where another relationship of the two would refuse it.
 */
export async function findChangeRefusals(
  database: Database,
  relationship: StoredRelationship
): Promise<Map<RelationshipType, Refusal>> {
  const { personId, relativeId } = relationship
  const kin = await readKin(database, personId, relationship)
  return new Map(
    RELATIONSHIP_TYPES.filter((type) => type !== relationship.type).flatMap(
      (type) => {
        const refusal = refuse(kin, relativeId, type)
        return refusal === undefined ? [] : [[type, refusal] as const]
      }
    )
  )
}