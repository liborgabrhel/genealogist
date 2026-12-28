import {
  findSharedParents,
  isPerson,
  type ParentPlaces,
  placeKey,
  type TreeLayout,
} from "./tree-layout.ts"

export type Direction = "down" | "left" | "right" | "up"

/** Where each arrow key leads from a node, as keys of places. */
export type Neighbors = Partial<Record<Direction, string>>

/** Only what an arrow needs to know about somebody: the anchor has no more. */
type Place = { left: number; top: number }
type Stop = { place: Place; down?: Place | undefined; up?: Place | undefined }

/**
 * Says where the arrow keys lead (11t). Up and down they go only where a line does, to the parents and to
 * the children, and to the first one from the left when there are more. To the sides they go along the row.
 * An empty place is one of the row, and up they come to it only where nobody is written down: whoever goes
 * up is after the ancestors, and nobody stands over an empty place.
 */
export function findNeighbors(layout: TreeLayout): Map<string, Neighbors> {
  const { anchor, partners, siblings } = layout.middle
  const parents = layout.parents.places.filter(isPerson)
  const couples = layout.grandparents?.couples ?? []
  const children = layout.children?.places ?? []

  const rows: Stop[][] = [
    couples.flatMap(({ child, places }) =>
      places.map((place) => ({
        place,
        down: parents.find(({ person }) => person.id === child.id),
      }))
    ),
    layout.parents.places.map((place) => ({
      place,
      down: anchor,
      up: isPerson(place)
        ? findFirstParent(
            couples.find(({ child }) => child.id === place.person.id)?.places
          )
        : undefined,
    })),
    [
      ...siblings.map((place) => ({
        place,
        up: findFirst(findSharedParents(place, parents)),
      })),
      {
        place: anchor,
        down: findFirst(children),
        up: findFirstParent(layout.parents.places),
      },
      ...partners.map((place) => ({
        place,
        down: findFirst(
          children.filter(({ partnerId }) => partnerId === place.person.id)
        ),
      })),
    ],
    children.map((place) => ({ place, up: anchor })),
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