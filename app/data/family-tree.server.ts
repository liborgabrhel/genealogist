import { type Database } from "remix/data-table"

import { findPersonRoles } from "./person-roles.server.ts"
import {
  findPeople,
  findRelatives,
  type PersonInFamily,
  type Relative,
  type Relatives,
} from "./relationships.server.ts"

/** Everybody around one person, who is the anchor of the tree: two generations up and one down. */
export type FamilyTree = {
  anchor: PersonInFamily
  relatives: Relatives
  /** The parents of each parent and of each child of the anchor, by the id of that parent or child. */
  parentsOf: Map<string, Relative[]>
  /** What stands for a missing first name of anybody in the tree, by their id (12p). */
  roles: Map<string, string>
}

/**
 * Reads the tree around a person, or `null` when there is nobody with the id.
 *
 * It asks twice, each time for a whole generation, and never follows whom it finds, so relationships that
 * lead in a circle cannot make it go on.
 */
export async function findFamilyTree(
  database: Database,
  anchorId: string
): Promise<FamilyTree | null> {
  const anchor = (await findPeople(database, [anchorId])).get(anchorId)
  if (anchor === undefined) return null

  const relatives = (await findRelatives(database, [anchorId])).get(anchorId)!
  const { children, parents, partners, siblings } = relatives
  const around = await findRelatives(database, [
    ...new Set([...parents, ...children].map(({ id }) => id)),
  ])
  const parentsOf = new Map(
    [...around].map(([id, { parents }]) => [id, parents])
  )
  const people = [anchor, ...parents, ...partners, ...siblings, ...children]
  return {
    anchor,
    relatives,
    parentsOf,
    roles: await findPersonRoles(database, [
      ...new Set([...people, ...[...parentsOf.values()].flat()].map(toId)),
    ]),
  }
}

const toId = ({ id }: { id: string }) => id