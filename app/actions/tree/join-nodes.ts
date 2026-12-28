import { type Sibling } from "../../data/relationships.server.ts"
import { isFormerPartner } from "../../utils/public/relationship-types.ts"
import {
  type ChildGroup,
  type Couple,
  type PersonSpot,
  type Spot,
} from "./place-people.ts"
import {
  type Bundle,
  type LineKind,
  rankBundles,
  type TreeLine,
} from "./tree-lines.ts"
import {
  CHILDREN_LINE,
  CHILDREN_LINES_MIDDLE,
  CHILDREN_TOP,
  FREE_LINE_STEPS,
  GAP,
  HALF_NODE,
  HALF_SIBLING_LINES,
  HALF_STEP,
  LINE_STEP,
  LINES_MIDDLE,
  NODE_BOTTOM,
  NODE_MIDDLE,
  NODE_TOP,
  PARENTS_TOP,
  PARTNERS_LINE,
  ROW_STEP,
  SHARED_SIBLINGS_LINE,
  STRAIGHT,
} from "./tree-measures.ts"

type Joint = {
  /** The top of the row the parents stand in. */
  top: number
  /** The height of the horizontal line, where there is one. */
  line: number
  /** The child: where they stand and the top of their node. */
  stem: number
  end: number
}

/** The lines of parents to their child: from between two of them, from under each of more. */
export function joinParents(
  spots: Spot[],
  middle: number,
  { end, line, stem, top }: Joint
): TreeLine[] {
  const kindOf = ({ person }: Spot): LineKind =>
    person === null ? "missing" : "direct"
  const kind = spots.some(({ person }) => person !== null)
    ? "direct"
    : "missing"

  if (spots.length > 2) {
    return [
      ...spots.map((spot): TreeLine => ({
        kind: kindOf(spot),
        points: toPoints([
          [spot.middle, top + NODE_BOTTOM],
          [spot.middle, line],
          [stem, line],
        ]),
      })),
      {
        kind,
        points: [
          [stem, line],
          [stem, end],
        ],
      },
    ]
  }
  const height = top + NODE_MIDDLE
  // The two are so near that the line can go down anywhere between them.
  const start = Math.abs(middle - stem) < GAP / 2 ? stem : middle
  return [
    ...spots.map((spot): TreeLine => ({
      kind: kindOf(spot),
      points: [
        [spot.middle + Math.sign(middle - spot.middle) * HALF_NODE, height],
        [start, height],
      ],
    })),
    {
      kind,
      points: toPoints([
        [start, height],
        [start, line],
        [stem, line],
        [stem, end],
      ]),
    },
  ]
}

/** The top of a row, with the lines that join it to the row before. */
type JoinedRow = { top: number; lines: TreeLine[] }

/** @param childTop The top of the row the children of the couples stand in. */
export function joinAncestors(couples: Couple[], childTop: number): JoinedRow {
  const ranks = rankBundles(
    couples.map(({ child, middle, spots }) => ({
      stem: child.middle,
      ends: spots.length > 2 ? spots.map(({ middle }) => middle) : [middle],
    }))
  )
  const highest = Math.max(0, ...ranks)
  const spread = measureSpread(highest)
  const top = childTop - ROW_STEP - spread
  const linesMiddle = childTop + LINES_MIDDLE - spread / 2
  const lines = couples.flatMap(({ child, middle, spots }, index) =>
    joinParents(spots, middle, {
      top,
      // The line nearest to the child is the lowest.
      line: linesMiddle - (ranks[index]! - highest / 2) * LINE_STEP,
      stem: child.middle,
      end: childTop + NODE_TOP,
    })
  )
  return { top, lines }
}

/** How much farther from each other two rows stand, when more lines are between them than fit. */
const measureSpread = (highest: number) =>
  Math.max(0, highest - FREE_LINE_STEPS) * LINE_STEP

/**
 * The lines of the siblings lead only from the parents they share with the anchor (11h). Whoever has them
 * all branches off the line of the anchor. With one parent written down it leads from under that one,
 * because nobody knows whether the other is shared. A sibling who shares nobody has none.
 */
export function joinSiblings(
  siblings: { person: Sibling; middle: number }[],
  parentSpots: Spot[]
): TreeLine[] {
  const parents = parentSpots.filter(({ person }) => person !== null)
  const groups = Map.groupBy(siblings, ({ person }) =>
    parents
      .filter(({ person: parent }) =>
        person.sharedParentIds.includes(parent!.id)
      )
      .map(({ middle }) => middle)
      .join(" ")
  )
  const all = parents.map(({ middle }) => middle).join(" ")
  const lines: TreeLine[] = []
  if (parents.length > 1) {
    lines.push(
      ...toBundle(
        SHARED_SIBLINGS_LINE,
        [],
        (groups.get(all) ?? []).map(({ middle }) => middle),
        0
      )
    )
    groups.delete(all)
  }
  groups.delete("")

  // Whoever stands nearest to the anchor has the highest line, so that the others pass under it.
  const byNearest = [...groups].toSorted(
    ([, first], [, second]) => second.at(-1)!.middle - first.at(-1)!.middle
  )
  // Lines of the same parent start beside each other, and beside the one to the anchor.
  const started = new Map<number, number>()
  for (const [index, [key, group]] of byNearest.entries()) {
    const starts = new Map(
      key.split(" ").map((text) => {
        const middle = Number(text)
        const before = started.get(middle) ?? (parents.length > 2 ? 1 : 0)
        started.set(middle, before + 1)
        return [middle, middle - before * GAP]
      })
    )
    // Right under a parent of theirs the line goes straight down. Under another one it would go on from
    // that one's, whose starts are to the left, so it ends on the right.
    const ends = group.map(
      ({ middle }) =>
        starts.get(middle) ??
        (parents.some((parent) => parent.middle === middle)
          ? middle + GAP
          : middle)
    )
    lines.push(
      ...toBundle(HALF_SIBLING_LINES[index]!, [...starts.values()], ends)
    )
  }
  return lines
}

/** A horizontal line with those above it and those under it. */
function toBundle(
  line: number,
  starts: number[],
  ends: number[],
  joint?: number
): TreeLine[] {
  if (ends.length === 0) return []
  const all = [...starts, ...ends, ...(joint === undefined ? [] : [joint])]
  const toLine = (points: TreeLine["points"]): TreeLine => ({
    kind: "plain",
    points,
  })
  return [
    toLine([
      [Math.min(...all), line],
      [Math.max(...all), line],
    ]),
    ...starts.map((middle) =>
      toLine([
        [middle, PARENTS_TOP + NODE_BOTTOM],
        [middle, line],
      ])
    ),
    ...ends.map((middle) =>
      toLine([
        [middle, line],
        [middle, NODE_TOP],
      ])
    ),
  ]
}

/**
 * The first partner is joined straight. The line to each of the others passes above those before them and
 * comes in from the left: through the first node it would make a couple of the two partners (11i).
 */
export function joinPartners(spots: PersonSpot[]): TreeLine[] {
  const others = spots.length - 1
  /** Steps of `step`, smaller when there are too many of them for the room. */
  const shift = (index: number, step: number, room: number) =>
    index * Math.min(step, room / Math.max(others, 1))
  return spots.map(({ middle, person }, index): TreeLine => {
    const kind = isFormerPartner(person.type) ? "former" : "plain"
    const end = middle - HALF_NODE
    if (index === 0) {
      return {
        kind,
        points: [
          [HALF_NODE, NODE_MIDDLE],
          [end, NODE_MIDDLE],
        ],
      }
    }
    const start = NODE_MIDDLE - shift(index, 7, 28)
    const turn = HALF_NODE + 8 - shift(index - 1, 4, 8)
    const line = PARTNERS_LINE - shift(index - 1, 8, 24)
    return {
      kind,
      points: [
        // Inside of the node, whose corner may be round.
        [HALF_NODE - 6, start],
        [turn, start],
        [turn, line],
        [middle - HALF_STEP, line],
        [middle - HALF_STEP, NODE_MIDDLE],
        [end, NODE_MIDDLE],
      ],
    }
  })
}

/** @param parentTop The top of the row the parents stand in, unless it is the one of the anchor. */
export function joinDescendants(
  groups: ChildGroup[],
  parentTop?: number
): JoinedRow {
  const bundles = groups.map(({ spots, stem }): Bundle => ({
    stem: stem.middle,
    ends: spots.map(({ middle }) =>
      Math.abs(middle - stem.middle) < STRAIGHT ? stem.middle : middle
    ),
  }))
  const ranks = rankBundles(bundles)
  const lowest = Math.max(0, ...ranks)
  const spread = measureSpread(lowest)
  const isUnderAnchor = parentTop === undefined
  const top = (isUnderAnchor ? CHILDREN_TOP : parentTop + ROW_STEP) + spread
  const linesMiddle = !isUnderAnchor
    ? top + LINES_MIDDLE - spread / 2
    : lowest === 0
      ? CHILDREN_LINE
      : CHILDREN_LINES_MIDDLE + spread / 2
  const lines = groups.flatMap(({ stem }, index) => {
    const { ends } = bundles[index]!
    const line = linesMiddle + (ranks[index]! - lowest / 2) * LINE_STEP
    const toLine = (points: TreeLine["points"]): TreeLine[] => {
      const kept = toPoints(points)
      return kept.length > 1 ? [{ kind: "direct", points: kept }] : []
    }
    return [
      ...toLine([
        [stem.middle, stem.top],
        [stem.middle, line],
      ]),
      ...toLine([
        [Math.min(stem.middle, ...ends), line],
        [Math.max(stem.middle, ...ends), line],
      ]),
      ...ends.flatMap((middle) =>
        toLine([
          [middle, line],
          [middle, top + NODE_TOP],
        ])
      ),
    ]
  })
  return { top, lines }
}

/** Leaves out a point that repeats the one before. */
const toPoints = (points: TreeLine["points"]): TreeLine["points"] =>
  points.filter(
    ([left, top], index) =>
      index === 0 ||
      left !== points[index - 1]![0] ||
      top !== points[index - 1]![1]
  )