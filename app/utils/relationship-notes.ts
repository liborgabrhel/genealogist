import { type PersonLife } from "../data/person-lives.server.ts"
import { findAgeRange, findBounds } from "./date-bounds.ts"
import { type DateSpan } from "./public/date-text.ts"
import { type RelationshipType } from "./public/relationship-types.ts"

/*
 * What is worth saying once a relationship is saved, and asks nobody for anything (14c).
 */

/** Hardly anybody lives to this age, so whoever is marked as living has probably died. */
const LONGEST_LIFE = 105

export type RelationshipNote =
  /** They are or were married, and the archive has no wedding of the two. */
  | { kind: "missing-wedding" }
  /** Whom the child has got by the new parent. */
  | { kind: "new-siblings"; childId: string; siblingIds: string[] }
  | { kind: "long-life"; personId: string; birth: DateSpan }

export type SavedRelationship = {
  type: RelationshipType
  /** Both of them. */
  people: { id: string; life: PersonLife }[]
  hasWedding: boolean
  /** The child of a parent that was added, with whom the parent brings. */
  child?: { id: string; newSiblingIds: string[] }
}

export function findNotes(
  { child, hasWedding, people, type }: SavedRelationship,
  today: Temporal.PlainDate
): RelationshipNote[] {
  const notes: RelationshipNote[] = []
  if ((type === "spouse" || type === "ex-spouse") && !hasWedding) {
    notes.push({ kind: "missing-wedding" })
  }
  if (child !== undefined && child.newSiblingIds.length > 0) {
    const { id, newSiblingIds } = child
    notes.push({
      kind: "new-siblings",
      childId: id,
      siblingIds: newSiblingIds,
    })
  }
  for (const { id, life } of people) {
    if (life.birth === null || !hasLongLife(life, today)) continue
    notes.push({ kind: "long-life", personId: id, birth: life.birth.date })
  }
  return notes
}

/** Whether somebody marked as living was certainly born too long ago to be. */
function hasLongLife(
  { birth, state }: PersonLife,
  today: Temporal.PlainDate
): boolean {
  if (state.kind !== "living" || birth === null) return false
  const bounds = findBounds(birth.date)
  if (bounds === undefined) return false
  return (
    findAgeRange(bounds, { first: today, last: today }).lowest >= LONGEST_LIFE
  )
}