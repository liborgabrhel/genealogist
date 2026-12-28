import {
  findSharedParents,
  isPerson,
  type ParentPlaces,
  type Place,
  placeKey,
  type TreeLayout,
} from "./tree-layout.ts"

export type Direction = "down" | "left" | "right" | "up"

/** Where each arrow key leads from a node, as keys of places. */
export type Neighbors = Partial<Record<Direction, string>>

type Stop = { place: Place; down?: Place | undefined; up?: Place | undefined }

/**
 * Says where the arrow keys lead (11t). Up and down they go only where a line does, to the parents and to
 * the children, and to the first one from the left when there are more. To the sides they go along the row.
 * An empty place is one of the row, and up they come to it only where nobody is written down: whoever goes
 * up is after the ancestors, and nobody stands over an empty place.
 */
export function findNeighbors(layout: TreeLayout): Map<string, Neighbors> {
  const { anchor, partners, siblings } = layout.middle
  const parentsOf = new Map(
    layout.ancestors.flatMap(({ couples }) =>
      couples.map(({ child, places }) => [placeKey(child), places])
    )
  )
  const childrenOf = Map.groupBy(
    layout.descendants.flatMap(({ places }) => places),
    ({ parent }) => placeKey(parent)
  )
  const parents = parentsOf.get(placeKey(anchor))!
  const children = childrenOf.get(placeKey(anchor)) ?? []

  const rows: Stop[][] = [
    ...layout.ancestors.map(({ couples }) =>
      couples.flatMap(({ child, places }) =>
        places.map((place) => ({
          place,
          down: child,
          up: findFirstParent(parentsOf.get(placeKey(place))),
        }))
      )
    ),
    [
      ...siblings.map((place) => ({
        place,
        up: findFirst(findSharedParents(place, parents.filter(isPerson))),
      })),
      {
        place: anchor,
        down: findFirst(children),
        up: findFirstParent(parents),
      },
      ...partners.map((place) => ({
        place,
        down: findFirst(
          children.filter(({ partnerId }) => partnerId === place.person.id)
        ),
      })),
    ],
    ...layout.descendants.map(({ places }) =>
      places.map((place) => ({
        place,
        down: findFirst(childrenOf.get(placeKey(place))),
        up: place.parent,
      }))
    ),
  ]
  return new Map(
    rows.flatMap((row) => {
      const inOrder = row.toSorted(
        (first, second) => first.place.left - second.place.left
      )
      return inOrder.map(({ down, place, up }, index) => [
        placeKey(place),
        {
          down: down && placeKey(down),
          left: index === 0 ? undefined : placeKey(inOrder[index - 1]!.place),
          right:
            index === inOrder.length - 1
              ? undefined
              : placeKey(inOrder[index + 1]!.place),
          up: up && placeKey(up),
        },
      ])
    })
  )
}

const findFirst = (places: Place[] = []): Place | undefined =>
  places.toSorted((first, second) => first.left - second.left)[0]

const findFirstParent = (
  places: ParentPlaces["places"] = []
): Place | undefined => findFirst(places.filter(isPerson)) ?? findFirst(places)