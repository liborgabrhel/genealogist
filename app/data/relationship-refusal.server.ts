import { type Database } from "remix/data-table"

import {
  type Kinship,
  type RelationshipType,
} from "../utils/public/relationship-types.ts"
import { listParentLinks } from "./parent-links.server.ts"
import {
  findRelatives,
  type NewRelationship,
  type Relative,
  type StoredRelationship,
} from "./relationships.server.ts"

/** Two persons are one of these to each other, and a former partner is a change of it, not another. */
export const PARTNER_TYPES: Kinship[] = [
  "spouse",
  "ex-spouse",
  "partner",
  "ex-partner",
]

/** Why two persons cannot be something to each other (14c). */
export type Refusal =
  | { reason: "self" }
  /** A line would lead back to its start. These are the ids on it, the oldest person first (14d). */
  | { reason: "cycle"; line: string[] }
  /**
   * The archive has it already, a partner of any kind too. `isDerived` is a sibling nobody wrote down,
   * who has a parent in common.
   */
  | { reason: "duplicate"; type: Kinship; isDerived: boolean }
  /** They would be written down as a sibling, and the parents say they are only a stepsibling (14s). */
  | { reason: "step-sibling" }

/** What the archive knows of the family of one person, enough to refuse anybody anything. */
export type Kin = {
  personId: string
  /** By the id of each, who leads to them from the person. */
  ancestors: Map<string, string>
  descendants: Map<string, string>
  /** What each relative is to the person already, by their id. */
  known: Map<string, Relative[]>
}

/**
 * @param changed A relationship of the person that is to be something else, so it stands in the way of
 *   nothing.
 */
export async function readKin(
  database: Database,
  personId: string,
  changed?: StoredRelationship
): Promise<Kin> {
  const links = (await listParentLinks(database)).filter(
    (link) => changed === undefined || !isLinkOf(link, changed)
  )
  const relatives = (await findRelatives(database, [personId])).get(personId)!
  return {
    personId,
    ancestors: findLine(
      personId,
      links.map(({ childId, parentId }) => [childId, parentId])
    ),
    descendants: findLine(
      personId,
      links.map(({ childId, parentId }) => [parentId, childId])
    ),
    known: Map.groupBy(
      Object.values(relatives)
        .flat()
        .filter(
          ({ relationshipId }) =>
            changed === undefined || relationshipId !== changed.id
        ),
      ({ id }) => id
    ),
  }
}

/** Whether the relationship is what makes the one a parent of the other. */
function isLinkOf(
  { childId, parentId }: { childId: string; parentId: string },
  { personId, relativeId, type }: StoredRelationship
): boolean {
  return type === "parent"
    ? childId === personId && parentId === relativeId
    : type === "child" && childId === relativeId && parentId === personId
}

/** Says why somebody cannot become this to the person, or `undefined` when they can. */
export function refuse(
  { ancestors, descendants, known, personId }: Kin,
  relativeId: string,
  type: RelationshipType
): Refusal | undefined {
  if (relativeId === personId) return { reason: "self" }

  if (type === "parent" && descendants.has(relativeId)) {
    const line = followLine(descendants, relativeId, personId).toReversed()
    return { reason: "cycle", line }
  }
  if (type === "child" && ancestors.has(relativeId)) {
    const line = followLine(ancestors, relativeId, personId)
    return { reason: "cycle", line }
  }

  const same = known
    .get(relativeId)
    ?.find((relative) => isSame(relative.type, type))
  if (same === undefined) return undefined
  if (same.type === "step-sibling") return { reason: "step-sibling" }
  const isDerived = same.relationshipId === null
  return { reason: "duplicate", type: same.type, isDerived }
}

/** Whether what somebody is already leaves no room for the other: a sibling is of one kind only. */
function isSame(known: Kinship, type: RelationshipType): boolean {
  return (
    known === type ||
    (PARTNER_TYPES.includes(known) && PARTNER_TYPES.includes(type)) ||
    (type === "sibling" &&
      (known === "half-sibling" || known === "step-sibling"))
  )
}

/** The same for one relationship that somebody is about to save. */
export async function findRefusal(
  database: Database,
  { personId, relativeId, type }: Omit<NewRelationship, "note">
): Promise<Refusal | undefined> {
  return refuse(await readKin(database, personId), relativeId, type)
}

/**
 * Everybody a line leads to from the person, with who comes before them on the shortest one. The
 * archive may hold a cycle, so each is passed once.
 */
export function findLine(
  personId: string,
  steps: [from: string, to: string][]
): Map<string, string> {
  const next = Map.groupBy(steps, ([from]) => from)
  const found = new Map<string, string>()
  const waiting = [personId]
  for (const id of waiting) {
    for (const [, relativeId] of next.get(id) ?? []) {
      if (found.has(relativeId)) continue
      found.set(relativeId, id)
      waiting.push(relativeId)
    }
  }
  return found
}

/** The ids from somebody on the line back to the person. */
function followLine(
  line: Map<string, string>,
  fromId: string,
  personId: string
): string[] {
  const ids = [fromId]
  for (let id = fromId; id !== personId;) {
    id = line.get(id)!
    ids.push(id)
  }
  return ids
}