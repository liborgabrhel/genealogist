import { and, type Database, inList } from "remix/data-table"

import { type ParentLink } from "../utils/sibling-kinds.ts"
import { relationships } from "./tables.ts"

/** Every parent with every child, for a question about the whole archive. */
export async function listParentLinks(
  database: Database
): Promise<{ childId: string; parentId: string }[]> {
  return database
    .query(relationships)
    .where({ type: "parent" })
    .select({
      childId: relationships.target_person_id,
      parentId: relationships.source_person_id,
    })
    .all()
}

/**
 * Reads what `findSiblings()` needs to know of some persons: whom their parents and step-parents are the
 * same to, and who else is a parent of those.
 *
 * @param known The parents and the step-parents of the persons, who are read already.
 * @param ignoredRowIds Rows of relationships to go on without.
 */
export async function findParentLinksAround(
  database: Database,
  known: ParentLink[],
  ignoredRowIds: string[] = []
): Promise<ParentLink[]> {
  const read = async (
    side: "source_person_id" | "target_person_id",
    ids: string[]
  ): Promise<ParentLink[]> => {
    if (ids.length === 0) return []
    const rows = await database
      .query(relationships)
      .where(
        and(
          inList(side, [...new Set(ids)]),
          inList("type", ["parent", "step-parent"])
        )
      )
      .select("id", "source_person_id", "target_person_id", "type")
      .all()
    return rows
      .filter(({ id }) => !ignoredRowIds.includes(id))
      .map((row) => ({
        childId: row.target_person_id,
        isStep: row.type === "step-parent",
        parentId: row.source_person_id,
      }))
  }

  const downwards = await read(
    "source_person_id",
    known.map(({ parentId }) => parentId)
  )
  const upwards = await read(
    "target_person_id",
    downwards.map(({ childId }) => childId)
  )
  return [...known, ...downwards, ...upwards]
}