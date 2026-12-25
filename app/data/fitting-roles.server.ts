import { type Database } from "remix/data-table"

import {
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../utils/public/relationship-types.ts"
import { readKin, refuse } from "./relationship-refusal.server.ts"
import { persons } from "./tables.ts"

/**
 * Finds what everybody else can still become to a person, by the id of the other: all that a save would
 * not refuse. What is only unlikely, such as a parent younger than the child, stays,
 * because a wrong date would hide the right person.
 */
export async function findFittingRoles(
  database: Database,
  personId: string
): Promise<Map<string, RelationshipType[]>> {
  const people = await database.query(persons).select("id").all()
  const kin = await readKin(database, personId)
  return new Map(
    people
      .filter(({ id }) => id !== personId)
      .map(({ id }) => [
        id,
        RELATIONSHIP_TYPES.filter(
          (type) => refuse(kin, id, type) === undefined
        ),
      ])
  )
}