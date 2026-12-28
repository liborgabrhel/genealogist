/*
 * The lines of the tree as points, and what keeps two of them from being read as one: a height of its
 * own for each that would run into another, and a gap where they have to cross (11h).
 */

/**
 * An ancestor or a descendant of the anchor, a former partner, a parent nobody has written down, and
 * everybody else.
 */
export type LineKind = "direct" | "former" | "missing" | "plain"

export type Point = [left: number, top: number]

export type TreeLine = { kind: LineKind; points: Point[] }

/** Where a line runs under another. `kind` is the one of the line that goes down through it. */
export type Crossing = { kind: LineKind; left: number; top: number }

/** Lines from one place to several, or the other way round, over a horizontal one. */
export type Bundle = {
  /** Where the one line goes up or down. */
  stem: number
  ends: number[]
}

/** A line as the `d` of an SVG path. */
export const toPath = (points: Point[]) =>
  `M${points.map(([left, top]) => `${left} ${top}`).join("L")}`

/** Two horizontal lines nearer than this would look like one. */
const CLEARANCE = 8

/**
 * Says how many steps farther from its stem than the nearest one each horizontal line has to be, so that
 * none lies on another and no stem crosses one. The bundles come from left to right.
 */
export function rankBundles(bundles: Bundle[]): number[] {
  const spans = bundles.map(({ ends, stem }) => ({
    from: Math.min(stem, ...ends),
    to: Math.max(stem, ...ends),
    stem,
  }))
  const pairs = spans.flatMap((first, index) =>
    spans.slice(index + 1).flatMap((second, offset) => {
      const areApart =
        first.to + CLEARANCE < second.from || second.to + CLEARANCE < first.from
      if (areApart) return []
      const secondIndex = index + 1 + offset
      // The stem that the other line passes has to end before it.
      const isSecondNearer =
        second.stem >= first.from && second.stem <= first.to
      return [
        isSecondNearer
          ? { farther: index, nearer: secondIndex }
          : { farther: secondIndex, nearer: index },
      ]
    })
  )
  const ranks = bundles.map(() => 0)
  // As many rounds as there can be steps, so that it ends whatever the pairs say.
  for (const _ of bundles) {
    for (const { farther, nearer } of pairs) {
      ranks[farther] = Math.max(ranks[farther]!, ranks[nearer]! + 1)
    }
  }
  return ranks
}

/** Finds where a line that goes up or down passes a horizontal one that it does not join. */
export function findCrossings(lines: TreeLine[]): Crossing[] {
  const segments = lines.flatMap(({ kind, points }) =>
    points.slice(1).map((end, index) => ({ end, kind, start: points[index]! }))
  )
  const horizontal = segments.filter(({ end, start }) => start[1] === end[1])
  return segments
    .filter(({ end, start }) => start[0] === end[0])
    .flatMap(({ end, kind, start }) => {
      const [left] = start
      return horizontal
        .filter(
          (line) =>
            isBetween(left, line.start[0], line.end[0]) &&
            isBetween(line.start[1], start[1], end[1])
        )
        .map((line) => ({ kind, left, top: line.start[1] }))
    })
}

const isBetween = (value: number, first: number, second: number) =>
  value > Math.min(first, second) && value < Math.max(first, second)