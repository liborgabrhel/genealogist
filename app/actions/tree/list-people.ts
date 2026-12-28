import { type PersonInFamily } from "../../data/relationships.server.ts"
import { isPerson, type TreeLayout } from "./tree-layout.ts"

/**
 * The persons of the archive who have a node in the tree. Whoever stands in it more than once is here once,
 * and the siblings who are only a number are not.
 */
export function listPeople(
  layout: TreeLayout,
  anchor: PersonInFamily
): PersonInFamily[] {
  const { partners, siblings } = layout.middle
  const places = [
    ...layout.ancestors.flatMap(({ couples }) =>
      couples.flatMap(({ places }) => places.filter(isPerson))
    ),
    ...siblings,
    ...partners,
    ...layout.descendants.flatMap(({ places }) => places),
  ]
  const people = [anchor, ...places.map(({ person }) => person)]
  return [...new Map(people.map((person) => [person.id, person])).values()]
}