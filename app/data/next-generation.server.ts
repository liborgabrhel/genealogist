import { and, type Database, eq, inList } from "remix/data-table"

import {
  compareRelatives,
  findPeople,
  type Relative,
  sortParents,
} from "./relationships.server.ts"
import { relationships } from "./tables.ts"

/**
 * Reads the recorded parents, or the children, of a whole generation at once, by the id of each person in
 * it. They come in the order `findRelatives()` has them in, which reads the siblings too.
 */
export async function findNextGeneration(
  database: Database,
  personIds: string[],
  type: "child" | "parent"
): Promise<Map<string, Relative[]>> {
  if (personIds.length === 0) return new Map()
  const rows = await database
    .query(relationships)
    .where(
      and(inList("target_person_id", [...new Set(personIds)]), eq("type", type))
    )
    .select({
      personId: relationships.target_person_id,
      relativeId: relationships.source_person_id,
      relationshipId: relationships.id,
      note: relationships.note,
    })
    .all()
  const people = await findPeople(
    database,
    rows.map(({ relativeId }) => relativeId)
  )
  const rowsOf = Map.groupBy(rows, ({ personId }) => personId)
  return new Map(
    personIds.map((id) => {
      const relatives = (rowsOf.get(id) ?? [])
        .map(({ note, relationshipId, relativeId }) => ({
          ...people.get(relativeId)!,
          type,
          relationshipId,
          note,
        }))
        .toSorted(compareRelatives)
      return [id, type === "parent" ? sortParents(relatives) : relatives]
    })
  )
}