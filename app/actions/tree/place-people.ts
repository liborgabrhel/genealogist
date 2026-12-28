import { type FamilyTree } from "../../data/family-tree.server.ts"
import {
  type PersonInFamily,
  type Relative,
} from "../../data/relationships.server.ts"
import { spreadBlocks } from "./spread-blocks.ts"
import {
  BLOCK_GAP,
  GAP,
  GROUP_GAP,
  HALF_STEP,
  NODE_BOTTOM,
  NODE_MIDDLE,
  STEP,
} from "./tree-measures.ts"

/** Somebody or nobody, by the middle of the node. */
export type Spot = { person: Relative | null; middle: number }
export type PersonSpot = { person: Relative; middle: number }

/**
 * Whoever is written down, with the middle of them all at `middle`. A person has two parents, so there are
 * at least two places: a father leaves the one on the right empty, a mother the one on the left.
 */
export function placeParents(parents: Relative[], middle: number): Spot[] {
  const [first] = parents
  const people: (Relative | null)[] =
    first === undefined
      ? [null, null]
      : parents.length > 1
        ? parents
        : first.gender === "female"
          ? [null, first]
          : [first, null]
  return people.map((person, index) => ({
    person,
    middle: middle + (index - (people.length - 1) / 2) * STEP,
  }))
}

export type Couple = {
  child: { person: PersonInFamily; middle: number }
  /** The middle of the parents. */
  middle: number
  spots: Spot[]
}

/** The parents of everybody in a row, together and as near above their child as the others allow. */
export function placeCouples(
  children: PersonSpot[],
  parentsOf: FamilyTree["parentsOf"]
): Couple[] {
  const couples = children.map((child) => ({
    child,
    parents: parentsOf.get(child.person.id) ?? [],
  }))
  const middles = spreadBlocks(
    couples.map(({ child, parents }) => ({
      wanted: child.middle,
      width: widthOf(Math.max(parents.length, 2)),
    })),
    BLOCK_GAP
  )
  return couples.map(({ child, parents }, index) => {
    const middle = middles[index]!
    return { child, middle, spots: placeParents(parents, middle) }
  })
}

const widthOf = (count: number) => count * STEP - GAP

export type ChildGroup = {
  /** Under whom they hang, unless it is the anchor. */
  parent: PersonSpot | undefined
  /** Whose children they are with the anchor, when they stand in the tree. */
  partnerId: string | undefined
  /** Where the line to the children starts. */
  stem: { middle: number; top: number }
  spots: PersonSpot[]
}

/**
 * The children under whom they are of: those of no partner under the anchor alone, then those of each
 * partner under the line between the two (11i).
 */
export function placeChildren(
  children: Relative[],
  partnerSpots: PersonSpot[],
  parentsOf: FamilyTree["parentsOf"]
): ChildGroup[] {
  const isChildOf = (child: Relative, parentId: string) =>
    (parentsOf.get(child.id) ?? []).some(({ id }) => id === parentId)
  const ofPartner = Map.groupBy(children, (child) =>
    partnerSpots.find(({ person }) => isChildOf(child, person.id))
  )
  const groups = [undefined, ...partnerSpots].flatMap((partner) => {
    const people = ofPartner.get(partner)
    if (people === undefined) return []
    const stem =
      partner === undefined
        ? { middle: 0, top: NODE_BOTTOM }
        : { middle: partner.middle - HALF_STEP, top: NODE_MIDDLE }
    return [{ parent: undefined, partnerId: partner?.person.id, people, stem }]
  })
  return spreadGroups(groups)
}

/**
 * The children of everybody in a row, under the one the row names. Who the other parent is does not show,
 * because the partners of the descendants are not in the tree.
 *
 * @param top The top of the row of the parents.
 */
export function placeGrandchildren(
  parents: PersonSpot[],
  top: number,
  childrenOf: FamilyTree["childrenOf"]
): ChildGroup[] {
  return spreadGroups(
    parents.flatMap((parent) => {
      const people = childrenOf.get(parent.person.id) ?? []
      const stem = { middle: parent.middle, top: top + NODE_BOTTOM }
      return people.length === 0
        ? []
        : [{ parent, partnerId: undefined, people, stem }]
    })
  )
}

/** Puts each group as near under its line as the others allow. */
function spreadGroups(
  groups: (Omit<ChildGroup, "spots"> & { people: Relative[] })[]
): ChildGroup[] {
  const middles = spreadBlocks(
    groups.map(({ people, stem }) => ({
      wanted: stem.middle,
      width: widthOf(people.length),
    })),
    GROUP_GAP
  )
  return groups.map(({ people, ...group }, index) => ({
    ...group,
    spots: people.map((person, place) => ({
      person,
      middle: middles[index]! + (place - (people.length - 1) / 2) * STEP,
    })),
  }))
}