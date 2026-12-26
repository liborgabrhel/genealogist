import { type FamilyTree } from "../../data/family-tree.server.ts"
import {
  type PersonInFamily,
  type Relative,
  type Sibling,
} from "../../data/relationships.server.ts"
import {
  joinChildren,
  joinGrandparents,
  joinParents,
  joinPartners,
  joinSiblings,
} from "./join-nodes.ts"
import {
  placeChildren,
  placeGrandparents,
  placeParents,
  type Spot,
} from "./place-people.ts"
import { type Crossing, findCrossings, type TreeLine } from "./tree-lines.ts"
import {
  ANCHOR_ROW_HEIGHT,
  BLOCK_GAP,
  BOTTOM_PADDING,
  CHILDREN_TOP,
  COUNT_WIDTH,
  GAP,
  GRANDPARENTS_TOP,
  HALF_NODE,
  NODE_TOP,
  NODE_WIDTH,
  PADDING,
  PARENTS_TOP,
  ROW_HEIGHT,
  SENTENCE_HEIGHT,
  SHARED_SIBLINGS_LINE,
  SHOWN_SIBLINGS,
  STEP,
} from "./tree-measures.ts"

export type PersonPlace<Person extends Relative = Relative> = {
  kind: "person"
  person: Person
  left: number
  top: number
}

type ChildPlace = PersonPlace & {
  /** Their other parent, when they hang from the line between the two. */
  partnerId: string | undefined
}

/** A parent the archive does not have. */
export type MissingPlace = { kind: "missing"; left: number; top: number }

export type ParentPlaces = {
  /** Whose parents they are. */
  child: PersonInFamily
  places: (MissingPlace | PersonPlace)[]
}

export type TreeRow = { height: number; top: number }

export type TreeLayout = {
  width: number
  height: number
  grandparents: (TreeRow & { couples: ParentPlaces[] }) | null
  parents: TreeRow & ParentPlaces
  middle: TreeRow & {
    anchor: { left: number; top: number }
    /** The oldest is first, on the left. */
    siblings: PersonPlace<Sibling>[]
    others: { left: number; siblings: Sibling[]; top: number } | null
    partners: PersonPlace[]
  }
  children: (TreeRow & { places: ChildPlace[] }) | null
  /** Nobody is in the tree with the anchor. */
  isAlone: boolean
  lines: TreeLine[]
  crossings: Crossing[]
}

export const isPerson = (
  place: MissingPlace | PersonPlace
): place is PersonPlace => place.kind === "person"

/** What a place is known by in the page, where the same person may have several. */
export const placeKey = ({ left, top }: { left: number; top: number }) =>
  `${left} ${top}`

/** The parents a sibling hangs from (11h). */
export const findSharedParents = (
  { person }: PersonPlace<Sibling>,
  parents: PersonPlace[]
) =>
  parents.filter(({ person: parent }) =>
    person.sharedParentIds.includes(parent.id)
  )

/**
 * Says where everybody in the tree stands and which lines join them (11e, 11h, 11i, 11j). It knows nothing
 * of HTML: the page only draws what comes out. A node is a place, not a person, because in tangled
 * relationships the same person has several (log 0022).
 */
export function layOutTree(tree: FamilyTree): TreeLayout {
  const { anchor, parentsOf, relatives } = tree
  const { children, parents, partners, siblings } = relatives

  const parentSpots = placeParents(parents, 0)
  const grandparents = placeGrandparents(parentSpots, parentsOf)
  const siblingSpots = siblings
    .slice(0, SHOWN_SIBLINGS)
    .map((sibling, index, shown) => ({
      person: sibling,
      middle: (index - shown.length) * STEP,
    }))
  const partnerSpots = partners.map((person, index) => ({
    person,
    middle: STEP + index * (NODE_WIDTH + BLOCK_GAP),
  }))
  const groups = placeChildren(children, partnerSpots, parentsOf)
  const childSpots = groups.flatMap(({ partnerId, spots }) =>
    spots.map((spot) => ({ ...spot, partnerId }))
  )
  const others = siblings.slice(SHOWN_SIBLINGS)

  const lines = [
    ...joinSiblings(siblingSpots, parentSpots),
    ...joinPartners(partnerSpots),
    ...joinGrandparents(grandparents),
    ...joinParents(parentSpots, 0, {
      top: PARENTS_TOP,
      line: SHARED_SIBLINGS_LINE,
      end: NODE_TOP,
      stem: 0,
    }),
    ...joinChildren(groups),
  ]

  const middles = [
    0,
    ...[
      ...parentSpots,
      ...grandparents.flatMap(({ spots }) => spots),
      ...siblingSpots,
      ...partnerSpots,
      ...childSpots,
    ].map(({ middle }) => middle),
  ]
  const countLeft = -SHOWN_SIBLINGS * STEP - HALF_NODE - GAP - COUNT_WIDTH
  const nodesLeft = Math.min(...middles) - HALF_NODE
  const from =
    Math.min(nodesLeft, others.length > 0 ? countLeft : nodesLeft) - PADDING
  const to = Math.max(...middles) + HALF_NODE + PADDING

  const isAlone =
    parents.length + partners.length + children.length + siblings.length === 0
  const above = grandparents.length > 0 ? GRANDPARENTS_TOP : PARENTS_TOP
  const below =
    childSpots.length > 0
      ? CHILDREN_TOP + ROW_HEIGHT + BOTTOM_PADDING
      : ANCHOR_ROW_HEIGHT + (isAlone ? SENTENCE_HEIGHT : BOTTOM_PADDING)

  const toPlace = (rowTop: number, middle: number) => ({
    left: middle - HALF_NODE - from,
    top: rowTop + NODE_TOP - above,
  })
  const toPersonPlace =
    (rowTop: number) =>
    <Person extends Relative>({
      person,
      middle,
    }: {
      person: Person
      middle: number
    }): PersonPlace<Person> => ({
      kind: "person",
      person,
      ...toPlace(rowTop, middle),
    })
  const toParentPlace =
    (rowTop: number) =>
    ({ person, middle }: Spot): MissingPlace | PersonPlace =>
      person === null
        ? { kind: "missing", ...toPlace(rowTop, middle) }
        : toPersonPlace(rowTop)({ person, middle })
  const shiftedLines = lines.map(({ kind, points }): TreeLine => ({
    kind,
    points: points.map(([left, top]) => [left - from, top - above]),
  }))

  return {
    width: to - from,
    height: below - above,
    grandparents:
      grandparents.length > 0
        ? {
            top: GRANDPARENTS_TOP - above,
            height: ROW_HEIGHT,
            couples: grandparents.map(({ child, spots }) => ({
              child,
              places: spots.map(toParentPlace(GRANDPARENTS_TOP)),
            })),
          }
        : null,
    parents: {
      top: PARENTS_TOP - above,
      height: ROW_HEIGHT,
      child: anchor,
      places: parentSpots.map(toParentPlace(PARENTS_TOP)),
    },
    middle: {
      top: -above,
      height: ANCHOR_ROW_HEIGHT,
      anchor: toPlace(0, 0),
      siblings: siblingSpots.map(toPersonPlace(0)),
      others:
        others.length > 0
          ? { siblings: others, left: countLeft - from, top: NODE_TOP - above }
          : null,
      partners: partnerSpots.map(toPersonPlace(0)),
    },
    children:
      childSpots.length > 0
        ? {
            top: CHILDREN_TOP - above,
            height: ROW_HEIGHT,
            places: childSpots.map(({ partnerId, ...spot }) => ({
              ...toPersonPlace(CHILDREN_TOP)(spot),
              partnerId,
            })),
          }
        : null,
    isAlone,
    lines: shiftedLines,
    crossings: findCrossings(shiftedLines),
  }
}