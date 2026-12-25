import { type Database } from "remix/data-table"

import {
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../utils/public/relationship-types.ts"
import { findRelatives, listParentLinks } from "./relationships.server.ts"
import { persons } from "./tables.ts"

/** Two persons are one of these to each other, and a former partner is a change of it, not another. */
const PARTNER_TYPES: RelationshipType[] = [
  "spouse",
  "ex-spouse",
  "partner",
  "ex-partner",
]

/**
 * Finds what everybody else can still become to a person, by the id of the other. A role left out is
 * one the archive holds already, a sibling by a shared parent too, or one by which a line would lead
 * back to its start (14c). What is only unlikely, such as a parent younger than the child, stays,
 * because a wrong date would hide the right person.
 */
export async function findFittingRoles(
  database: Database,
  personId: string
): Promise<Map<string, RelationshipType[]>> {
  const people = await database.query(persons).select("id").all()
  const links = await listParentLinks(database)
  const ancestors = findLine(
    personId,
    links.map(({ childId, parentId }) => [childId, parentId])
  )
  const descendants = findLine(
    personId,
    links.map(({ childId, parentId }) => [parentId, childId])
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
        const isPartner = written.some((type) => PARTNER_TYPES.includes(type))
        return [
          id,
          RELATIONSHIP_TYPES.filter(
            (type) =>
              !written.includes(type) &&
              !(PARTNER_TYPES.includes(type) && isPartner) &&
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