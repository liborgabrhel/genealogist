import { type Database } from "remix/data-table"

import {
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "./relationship-types.ts"
import { findRelatives } from "./relationships.server.ts"
import { persons, relationships } from "./tables.ts"

/**
 * Finds what everybody else can still become to a person, by the id of the other. A role left out is
 * one that could not be saved (14c): it is written already, or a line would lead back to its start.
 * What is only unlikely, such as a parent younger than the child, stays, because a wrong date would
 * hide the right person.
 */
export async function findFittingRoles(
  database: Database,
  personId: string
): Promise<Map<string, RelationshipType[]>> {
  const people = await database.query(persons).select("id").all()
  const links = await database
    .query(relationships)
    .where({ type: "parent" })
    .select("source_person_id", "target_person_id")
    .all()
  const ancestors = findLine(
    personId,
    links.map((link) => [link.target_person_id, link.source_person_id])
  )
  const descendants = findLine(
    personId,
    links.map((link) => [link.source_person_id, link.target_person_id])
  )

  const relatives = (await findRelatives(database, [personId])).get(personId)!
  const writtenRoles = Map.groupBy(
    Object.values(relatives).flat(),
    ({ id }) => id
  )

  return new Map(
    people
      .filter(({ id }) => id !== personId)
      .map(({ id }) => {
        const written = writtenRoles.get(id)?.map(({ type }) => type) ?? []
        return [
          id,
          RELATIONSHIP_TYPES.filter(
            (type) =>
              !written.includes(type) &&
              !(type === "parent" && descendants.has(id)) &&
              !(type === "child" && ancestors.has(id))
          ),
        ]
      })
  )
}

/** Everybody a line leads to from the person. The archive may hold a cycle, so each is passed once. */
function findLine(
  personId: string,
  steps: [from: string, to: string][]
): Set<string> {
  const next = Map.groupBy(steps, ([from]) => from)
  const found = new Set<string>()
  const waiting = [personId]
  for (const id of waiting) {
    for (const [, relativeId] of next.get(id) ?? []) {
      if (found.has(relativeId)) continue
      found.add(relativeId)
      waiting.push(relativeId)
    }
  }
  return found
}