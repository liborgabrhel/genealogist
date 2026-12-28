import { type FamilyTree } from "../../data/family-tree.server.ts"
import { isPerson, type PersonPlace, type TreeLayout } from "./tree-layout.ts"

/** A node past which the archive goes on and the tree does not. */
export type Continuation = { place: PersonPlace; type: "child" | "parent" }

/**
 * Finds whose parents or children the range leaves out (11x). Only the farthest generation it reaches has any.
 */
export function findContinuations(
  { ancestors, descendants }: TreeLayout,
  {
    range,
    withChildren,
    withParents,
  }: Pick<FamilyTree, "range" | "withChildren" | "withParents">
): Continuation[] {
  const oldest = ancestors[range.ancestors - 1]?.couples ?? []
  const youngest = descendants[range.descendants - 1]?.places ?? []
  return [
    ...oldest
      .flatMap(({ places }) => places.filter(isPerson))
      .filter(({ person }) => withParents.has(person.id))
      .map((place) => ({ place, type: "parent" as const })),
    ...youngest
      .filter(({ person }) => withChildren.has(person.id))
      .map((place) => ({ place, type: "child" as const })),
  ]
}