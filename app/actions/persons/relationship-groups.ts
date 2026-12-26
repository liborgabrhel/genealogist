import {
  type Relative,
  type Relatives,
  type Sibling,
} from "../../data/relationships.server.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

/** One card of the overview of a person's relationships (14b). */
export type RelationshipGroup = {
  key: keyof Relatives
  title: string
  /** Who is written down. A sibling is among them even when they share a parent (14s). */
  written: (Relative & { relationshipId: string })[]
  /** The siblings who come only from the parents. */
  derived: Sibling[]
}

const TITLES: [key: keyof Relatives, title: string][] = [
  ["parents", "Rodiče"],
  ["partners", "Partneři"],
  ["children", "Děti"],
  ["siblings", "Sourozenci"],
  ["stepParents", "Nevlastní rodiče"],
  ["stepChildren", "Nevlastní děti"],
]

/** Sorts the relatives into the groups in the order they are drawn in, the empty ones among them. */
export function groupRelationships(relatives: Relatives): RelationshipGroup[] {
  return TITLES.map(([key, title]) => {
    const isWritten = (
      relative: Relative
    ): relative is Relative & { relationshipId: string } =>
      relative.relationshipId !== null
    return {
      key,
      title,
      written: (relatives[key] as Relative[]).filter(isWritten),
      derived:
        key === "siblings"
          ? relatives.siblings.filter((sibling) => !isWritten(sibling))
          : [],
    }
  })
}

/** The other relationships of the two, when somebody is written down as more than one relative (14t). */
export function findOtherRelationships(
  groups: RelationshipGroup[],
  { id, relationshipId }: Pick<Relative, "id" | "relationshipId">
): Relative[] {
  return groups
    .flatMap(({ written }) => written)
    .filter(
      (other) => other.id === id && other.relationshipId !== relationshipId
    )
}

/** The parents two siblings have in common, by name unless it is the only two there are (14s). */
export function writeSharedParents(
  sharedParentIds: string[],
  parents: Relative[]
): string {
  if (sharedParentIds.length === 2 && parents.length === 2) {
    return "oba rodiče společní"
  }
  const names = parents
    .filter(({ id }) => sharedParentIds.includes(id))
    .map(({ first_name, last_name }) => writePersonName(first_name, last_name))
  return `${names.length === 1 ? "společný rodič" : "společní rodiče"}: ${names.join(", ")}`
}

/** The id of the name in the row of a written relationship, by the id of the relationship. */
export const toRelationshipElementId = (relationshipId: string): string =>
  `relationship-${relationshipId}`

/** The id of the name in the row of a sibling who comes from the parents, by the id of the sibling. */
export const toSiblingElementId = (personId: string): string =>
  `sibling-${personId}`

/**
 * Whose name gets the focus once the relationship is deleted: the next one in its group, or the one
 * before the last. A sibling who shares a parent is still there, among those from the parents (14y).
 */
export function findNextElementId(
  relatives: Relatives,
  relationshipId: string
): string | undefined {
  const sibling = relatives.siblings.find(
    (relative) => relative.relationshipId === relationshipId
  )
  if (sibling !== undefined && sibling.sharedParentIds.length > 0) {
    return toSiblingElementId(sibling.id)
  }
  for (const { derived, written } of groupRelationships(relatives)) {
    const index = written.findIndex(
      (relative) => relative.relationshipId === relationshipId
    )
    if (index === -1) continue
    const next = written[index + 1] ?? written[index - 1]
    if (next !== undefined) return toRelationshipElementId(next.relationshipId)
    // The card stays for them, right below where the row was.
    return derived[0] && toSiblingElementId(derived[0].id)
  }
  return undefined
}