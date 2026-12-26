import {
  type Relative,
  type Relatives,
  type Sibling,
} from "../../data/relationships.server.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import { judgeWrittenSibling } from "./written-sibling.ts"

/** One card of the overview of a person's relationships (14b). */
export type RelationshipGroup = {
  key: keyof Relatives
  title: string
  /** Who is written down. A sibling is among them even when they share a parent (14s). */
  written: (Relative & { relationshipId: string })[]
  /** The siblings of any kind who come only from the parents. */
  derived: Sibling[]
}

const TITLES: [key: keyof Relatives, title: string][] = [
  ["parents", "Rodiče"],
  ["partners", "Partneři"],
  ["children", "Děti"],
  ["siblings", "Sourozenci"],
  ["stepParents", "Nevlastní rodiče"],
  ["stepChildren", "Nevlastní děti"],
  ["stepSiblings", "Nevlastní sourozenci"],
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
        key === "siblings" || key === "stepSiblings"
          ? relatives[key].filter((sibling) => !isWritten(sibling))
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

/**
 * Whoever makes them siblings of the person, of any kind: the parents both have, or those who are a
 * parent of the one and a step-parent of the other. They come in the order of their cards, each once.
 */
export function findSiblingParents(
  siblings: Sibling[],
  { parents, stepParents }: Pick<Relatives, "parents" | "stepParents">
): Relative[] {
  const ids = siblings.flatMap(({ joiningParentIds, sharedParentIds }) => [
    ...sharedParentIds,
    ...joiningParentIds,
  ])
  const found = [...parents, ...stepParents].filter(({ id }) =>
    ids.includes(id)
  )
  // Somebody may be written down as both to the person.
  return [...new Map(found.map((parent) => [parent.id, parent])).values()]
}

/** Says by whom somebody is a sibling of the person, a line for each reason (14s). */
export function writeSiblingReasons(
  sibling: Sibling,
  relatives: Pick<Relatives, "parents" | "stepParents">,
  personName: string
): string[] {
  const { sharedParentIds } = sibling
  const { parents } = relatives
  const found = findSiblingParents([sibling], relatives)
  if (sharedParentIds.length > 0) {
    return [writeSharedParents(sibling, found, parents.length)]
  }
  const siblingName = nameOf(sibling)
  return found.map((parent) => {
    const isOfPerson = parents.some(({ id }) => id === parent.id)
    const [child, stepChild] = isOfPerson
      ? [personName, siblingName]
      : [siblingName, personName]
    const write = (type: "parent" | "step-parent", name: string) =>
      writeRelationship(type, parent.gender, name)
    return `${nameOf(parent)}, ${write("parent", child)} a ${write("step-parent", stepChild)}`
  })
}

/** By name, unless they are the only two there are, and what is known of the other ones. */
function writeSharedParents(
  { type }: Sibling,
  shared: Relative[],
  parentCount: number
): string {
  if (shared.length === 2 && parentCount === 2) return "oba rodiče společní"
  const names = shared.map(nameOf).join(", ")
  if (shared.length > 1) return `společní rodiče: ${names}`
  // Of a person who has only this one, the card of the parents says that the other is missing.
  const others =
    type === "half-sibling"
      ? ", další rodiče se liší"
      : parentCount > 1
        ? ", další rodič neuveden"
        : ""
  return `společný rodič: ${names}${others}`
}

const nameOf = ({
  first_name,
  last_name,
}: Pick<Relative, "first_name" | "last_name">) =>
  writePersonName(first_name, last_name)

/** The id of the name in the row of a written relationship, by the id of the relationship. */
export const toRelationshipElementId = (relationshipId: string): string =>
  `relationship-${relationshipId}`

/** The id of the name in the row of a sibling who comes from the parents, by the id of the sibling. */
export const toSiblingElementId = (personId: string): string =>
  `sibling-${personId}`

/**
 * Whose name gets the focus once the relationship is deleted: the next one in its group, or the one
 * before the last. A sibling whom the parents know as well is still there, among those from the parents
 * (14y).
 */
export function findNextElementId(
  relatives: Relatives,
  relationshipId: string
): string | undefined {
  const sibling = relatives.siblings.find(
    (relative) => relative.relationshipId === relationshipId
  )
  if (sibling !== undefined && judgeWrittenSibling(sibling) !== undefined) {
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