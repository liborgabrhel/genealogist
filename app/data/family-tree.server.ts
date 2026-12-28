import { type Database } from "remix/data-table"

import { writePersonRole } from "../utils/person-role.ts"
import { findNextGeneration } from "./next-generation.server.ts"
import { findWhoHas } from "./recorded-relatives.server.ts"
import {
  findPeople,
  findRelatives,
  type PersonInFamily,
  type Relative,
  type Relatives,
} from "./relationships.server.ts"

/** How many generations the tree has over the anchor and under them, one at least. */
export type TreeRange = { ancestors: number; descendants: number }

/** Everybody around one person, who is the anchor of the tree. */
export type FamilyTree = {
  anchor: PersonInFamily
  range: TreeRange
  relatives: Relatives
  /** The parents of each ancestor but the farthest, and of each child of the anchor, by the id of that one. */
  parentsOf: Map<string, Relative[]>
  /** The children of each descendant but the farthest, by the id of that one. */
  childrenOf: Map<string, Relative[]>
  /** Who of everybody here has a recorded parent, whether the range leaves them out or not. */
  withParents: Set<string>
  /** Who in the farthest generation has children, whom the range leaves out. */
  withChildren: Set<string>
  /** What stands for the first name of the anchor when nobody knows it (12p). */
  role: string | null
}

/**
 * Reads the tree around a person, or `null` when there is nobody with the id.
 *
 * It asks once for each generation of the range, for all of it at once, and ends with the range, so
 * relationships that lead in a circle cannot make it go on.
 */
export async function findFamilyTree(
  database: Database,
  anchorId: string,
  range: TreeRange
): Promise<FamilyTree | null> {
  const anchor = (await findPeople(database, [anchorId])).get(anchorId)
  if (anchor === undefined) return null

  const relatives = (await findRelatives(database, [anchorId])).get(anchorId)!
  const { children, parents, partners, siblings } = relatives
  const ofChildren = await findNextGeneration(
    database,
    children.map(({ id }) => id),
    "parent"
  )
  const over = await findFurther(database, parents, "parent", range.ancestors)
  const under = await findFurther(
    database,
    children,
    "child",
    range.descendants
  )
  const everybody = [
    anchor,
    ...parents,
    ...siblings,
    ...partners,
    ...children,
    ...[...over.found.values(), ...under.found.values()].flat(),
  ]
  return {
    anchor,
    range,
    relatives,
    parentsOf: new Map([...ofChildren, ...over.found]),
    childrenOf: under.found,
    withParents: await findWhoHas(
      database,
      "parent",
      everybody.map(({ id }) => id)
    ),
    withChildren: await findWhoHas(database, "child", under.farthestIds),
    role:
      anchor.first_name === null
        ? writePersonRole(anchor.gender, relatives)
        : null,
  }
}

/** Reads the generations after the first, whose people are known already. */
async function findFurther(
  database: Database,
  first: Relative[],
  type: "child" | "parent",
  generations: number
): Promise<{ farthestIds: string[]; found: Map<string, Relative[]> }> {
  const found = new Map<string, Relative[]>()
  let ids = new Set(first.map(({ id }) => id))
  for (let generation = 1; generation < generations; generation += 1) {
    // Whoever stands in two generations is asked about once, and followed from both.
    const unasked = [...ids].filter((id) => !found.has(id))
    const next = await findNextGeneration(database, unasked, type)
    for (const [id, relatives] of next) found.set(id, relatives)
    ids = new Set([...ids].flatMap((id) => found.get(id)!.map(({ id }) => id)))
  }
  return { farthestIds: [...ids], found }
}