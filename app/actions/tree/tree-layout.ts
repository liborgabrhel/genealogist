import { type FamilyTree } from "../../data/family-tree.server.ts"
import {
  type PersonInFamily,
  type Relative,
  type Sibling,
} from "../../data/relationships.server.ts"
import {
  joinAncestors,
  joinDescendants,
  joinParents,
  joinPartners,
  joinSiblings,
} from "./join-nodes.ts"
import {
  type ChildGroup,
  type Couple,
  type PersonSpot,
  placeChildren,
  placeCouples,
  placeGrandchildren,
  placeParents,
  type Spot,
} from "./place-people.ts"
import { type Crossing, findCrossings, type TreeLine } from "./tree-lines.ts"
import {
  ANCHOR_ROW_HEIGHT,
  BLOCK_GAP,
  BOTTOM_PADDING,
  COUNT_WIDTH,
  GAP,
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

export type Place = { left: number; top: number }

export type PersonPlace<Person extends Relative = Relative> = Place & {
  kind: "person"
  person: Person
}

export type ChildPlace = PersonPlace & {
  /** Under whom they hang, the anchor or one of the row before. */
  parent: Place & { person: PersonInFamily }
  /** Their other parent, when they hang from the line between the two. */
  partnerId: string | undefined
}

/** A parent the archive does not have. */
export type MissingPlace = Place & { kind: "missing" }

export type ParentPlaces = {
  /** Whose parents they are, the anchor or one of the row before. */
  child: Place & { person: PersonInFamily }
  places: (MissingPlace | PersonPlace)[]
}

export type TreeRow = { height: number; top: number }

export type TreeLayout = {
  width: number
  height: number
  /** The parents are first. Everybody in a row has two places over them at least, but in the last one. */
  ancestors: (TreeRow & { couples: ParentPlaces[] })[]
  middle: TreeRow & {
    anchor: Place
    /** The oldest is first, on the left. */
    siblings: PersonPlace<Sibling>[]
    others: (Place & { siblings: Sibling[] }) | null
    partners: PersonPlace[]
  }
  /** The children are first. */
  descendants: (TreeRow & { places: ChildPlace[] })[]
  /** Nobody is in the tree with the anchor. */
  isAlone: boolean
  lines: TreeLine[]
  crossings: Crossing[]
}

export const isPerson = (
  place: MissingPlace | PersonPlace
): place is PersonPlace => place.kind === "person"

/** What a place is known by in the page, where the same person may have several. */
export const placeKey = ({ left, top }: Place) => `${left} ${top}`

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
 *
 * The rows are laid out from the anchor outwards, so a further generation moves nobody to the side.
 */
export function layOutTree(tree: FamilyTree): TreeLayout {
  const { anchor, parentsOf, relatives } = tree
  const { children, parents, partners, siblings } = relatives

  const parentSpots = placeParents(parents, 0)
  const ancestors = layOutAncestors(tree, parentSpots)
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
  const descendants = layOutDescendants(
    tree,
    placeChildren(children, partnerSpots, parentsOf)
  )
  const others = siblings.slice(SHOWN_SIBLINGS)

  const lines = [
    ...joinSiblings(siblingSpots, parentSpots),
    ...joinPartners(partnerSpots),
    ...ancestors.flatMap(({ lines }) => lines),
    ...descendants.flatMap(({ lines }) => lines),
  ]

  const middles = [
    0,
    ...[
      ...ancestors.flatMap(({ couples }) => couples),
      ...descendants.flatMap(({ groups }) => groups),
      { spots: siblingSpots },
      { spots: partnerSpots },
    ].flatMap(({ spots }) => spots.map(({ middle }) => middle)),
  ]
  const countLeft = -SHOWN_SIBLINGS * STEP - HALF_NODE - GAP - COUNT_WIDTH
  const nodesLeft = Math.min(...middles) - HALF_NODE
  const from =
    Math.min(nodesLeft, others.length > 0 ? countLeft : nodesLeft) - PADDING
  const to = Math.max(...middles) + HALF_NODE + PADDING

  const isAlone =
    parents.length + partners.length + children.length + siblings.length === 0
  const above = ancestors.at(-1)!.top
  const lastRow = descendants.at(-1)
  const below =
    lastRow !== undefined
      ? lastRow.top + ROW_HEIGHT + BOTTOM_PADDING
      : ANCHOR_ROW_HEIGHT + (isAlone ? SENTENCE_HEIGHT : BOTTOM_PADDING)

  const toPlace = (rowTop: number, middle: number): Place => ({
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
    ancestors: ancestors.map(({ couples, top }, index) => ({
      top: top - above,
      height: ROW_HEIGHT,
      couples: couples.map(({ child: { middle, person }, spots }) => ({
        child: { person, ...toPlace(ancestors[index - 1]?.top ?? 0, middle) },
        places: spots.map(toParentPlace(top)),
      })),
    })),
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
    descendants: descendants.map(({ groups, top }, index) => ({
      top: top - above,
      height: ROW_HEIGHT,
      places: groups.flatMap(({ parent, partnerId, spots }) => {
        const { middle, person } = parent ?? { middle: 0, person: anchor }
        const parentTop = descendants[index - 1]?.top ?? 0
        return spots.map((spot) => ({
          ...toPersonPlace(top)(spot),
          parent: { person, ...toPlace(parentTop, middle) },
          partnerId,
        }))
      }),
    })),
    isAlone,
    lines: shiftedLines,
    crossings: findCrossings(shiftedLines),
  }
}

type AncestorRow = { couples: Couple[]; lines: TreeLine[]; top: number }

/** The parents, and over them as many generations as the range has and somebody is in. */
function layOutAncestors(
  { anchor, parentsOf, range }: FamilyTree,
  parentSpots: Spot[]
): AncestorRow[] {
  const joint = { line: SHARED_SIBLINGS_LINE, end: NODE_TOP, stem: 0 }
  const rows: AncestorRow[] = [
    {
      couples: [
        { child: { person: anchor, middle: 0 }, middle: 0, spots: parentSpots },
      ],
      lines: joinParents(parentSpots, 0, { ...joint, top: PARENTS_TOP }),
      top: PARENTS_TOP,
    },
  ]
  while (rows.length < range.ancestors) {
    const { couples, top } = rows.at(-1)!
    const next = placeCouples(
      couples.flatMap(({ spots }) => spots.filter(isTaken)),
      parentsOf
    )
    if (next.length === 0) break
    rows.push({ couples: next, ...joinAncestors(next, top) })
  }
  return rows
}

const isTaken = (spot: Spot): spot is PersonSpot => spot.person !== null

type DescendantRow = { groups: ChildGroup[]; lines: TreeLine[]; top: number }

/** The children, and under them as many generations as the range has and somebody is in. */
function layOutDescendants(
  { childrenOf, range }: FamilyTree,
  children: ChildGroup[]
): DescendantRow[] {
  const rows: DescendantRow[] = []
  let groups = children
  while (groups.length > 0) {
    const row = { groups, ...joinDescendants(groups, rows.at(-1)?.top) }
    rows.push(row)
    if (rows.length >= range.descendants) break
    groups = placeGrandchildren(
      groups.flatMap(({ spots }) => spots),
      row.top,
      childrenOf
    )
  }
  return rows
}