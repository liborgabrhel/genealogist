import { type Gender } from "../data/genders.ts"
import { findAgeRange, findBounds, isSurelyBefore } from "./date-bounds.ts"
import { type DateSpan } from "./public/date-text.ts"

/*
 * What is only unlikely between a parent and a child, and is saved once somebody confirms it (14c).
 * A birth that is not known well enough warns of nothing.
 */

/** Whoever is younger than this was hardly a parent. */
const LOWEST_AGE = 15

/** The same for whoever is older, by the sex. One that is not stated has the wider limit. */
const HIGHEST_AGES = { male: 80, female: 55, unstated: 80 }

/** A parent with the dates a warning tells them by. */
type KnownParent = {
  id: string
  birth: DateSpan | null
  death: DateSpan | null
}

export type RelationshipWarning = { childId: string; parentId: string } & (
  | {
      kind: "younger-parent" | "young-parent" | "old-parent"
      parentBirth: DateSpan
      childBirth: DateSpan
      /** How old the parent can have been at the birth of the child, at least and at most. */
      ages: { lowest: number; highest: number }
    }
  | {
      kind: "third-parent"
      /** Those the child has already, two or more. */
      knownParents: KnownParent[]
      /** Whether the parent can be saved as a step-parent instead. */
      canBeStep: boolean
    }
)

export type ParentAndChild = {
  parent: { id: string; gender: Gender | null; birth: DateSpan | null }
  child: {
    id: string
    birth: DateSpan | null
    /** The parent may be among them, when the relationship is saved already. */
    parents: KnownParent[]
    stepParentIds: string[]
  }
}

export function findWarnings({
  child,
  parent,
}: ParentAndChild): RelationshipWarning[] {
  const warnings: RelationshipWarning[] = []
  const pair = { childId: child.id, parentId: parent.id }

  const parentBounds = parent.birth && findBounds(parent.birth)
  const childBounds = child.birth && findBounds(child.birth)
  if (parentBounds && childBounds) {
    const ages = findAgeRange(parentBounds, childBounds)
    const kind = isSurelyBefore(childBounds, parentBounds)
      ? "younger-parent"
      : ages.highest < LOWEST_AGE
        ? "young-parent"
        : ages.lowest > HIGHEST_AGES[parent.gender ?? "unstated"]
          ? "old-parent"
          : undefined
    if (kind !== undefined) {
      const births = { parentBirth: parent.birth!, childBirth: child.birth! }
      warnings.push({ kind, ...pair, ...births, ages })
    }
  }

  const knownParents = child.parents.filter(({ id }) => id !== parent.id)
  if (knownParents.length >= 2) {
    warnings.push({
      kind: "third-parent",
      ...pair,
      knownParents,
      canBeStep: !child.stepParentIds.includes(parent.id),
    })
  }
  return warnings
}

/**
 * What the form sends back to confirm a warning. It holds everything the warning says, so a confirmed
 * one covers neither another person nor a date somebody has corrected since.
 */
export function writeWarningKey(warning: RelationshipWarning): string {
  return JSON.stringify(warning)
}