import { type Relative, type Sibling } from "../../data/relationships.server.ts"

/**
 * What the parents say of somebody who is written down as a sibling: that nobody has to write it down,
 * or that they are only a stepsibling (14aa). `undefined` when they say nothing, and of anybody else.
 */
export type SiblingVerdict = "doubtful" | "redundant"

export function judgeWrittenSibling(
  relative: Relative | Sibling
): SiblingVerdict | undefined {
  if (relative.relationshipId === null || !("sharedParentIds" in relative)) {
    return undefined
  }
  if (relative.sharedParentIds.length > 0) return "redundant"
  return relative.joiningParentIds.length > 0 ? "doubtful" : undefined
}