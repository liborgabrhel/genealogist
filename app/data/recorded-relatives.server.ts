import { and, type Database, eq, inList } from "remix/data-table"

import { relationships } from "./tables.ts"

/** Which of these people have a recorded parent, or a child, without reading who it is. */
export async function findWhoHas(
  database: Database,
  type: "child" | "parent",
  personIds: string[]
): Promise<Set<string>> {
  if (personIds.length === 0) return new Set()
  const rows = await database
    .query(relationships)
    .where(and(inList("target_person_id", personIds), eq("type", type)))
    .select({ personId: relationships.target_person_id })
    .all()
  return new Set(rows.map(({ personId }) => personId))
}