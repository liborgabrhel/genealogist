import { and, type Database, inList, isNull } from "remix/data-table"

import { writePersonRole } from "../utils/person-role.ts"
import { findRelatives } from "./relationships.server.ts"
import { persons } from "./tables.ts"

/**
 * What stands for the first name nobody knows, by the person's id: _otec osoby Alois Malý_ (12p).
 * Whoever has a first name, or no relative, is not in it.
 */
export async function findPersonRoles(
  database: Database,
  personIds: string[]
): Promise<Map<string, string>> {
  if (personIds.length === 0) return new Map()
  const people = await database
    .query(persons)
    .where(and(inList("id", personIds), isNull("first_name")))
    .select("id", "gender")
    .all()
  const relatives = await findRelatives(
    database,
    people.map(({ id }) => id)
  )
  return new Map(
    people.flatMap(({ gender, id }) => {
      const role = writePersonRole(gender, relatives.get(id)!)
      return role === null ? [] : [[id, role]]
    })
  )
}