import { isPerson, type TreeLayout } from "./tree-layout.ts"

/**
 * How many persons of the archive have a node in the tree. Whoever stands in it more than once is one, and
 * the siblings who are only a number are not in it.
 */
export function countPeople(layout: TreeLayout, anchorId: string): number {
  const { partners, siblings } = layout.middle
  const places = [
    ...layout.ancestors.flatMap(({ couples }) =>
      couples.flatMap(({ places }) => places.filter(isPerson))
    ),
    ...siblings,
    ...partners,
    ...layout.descendants.flatMap(({ places }) => places),
  ]
  return new Set([anchorId, ...places.map(({ person }) => person.id)]).size
}
