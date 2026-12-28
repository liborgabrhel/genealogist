import { type Point, type TreeLine } from "./tree-lines.ts"
import {
  findSharedParents,
  isPerson,
  type Place,
  placeKey,
  type PersonPlace,
  type TreeLayout,
} from "./tree-layout.ts"
import { NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"

/** Through whom and along which lines somebody is related to the anchor. */
export type Way = {
  lines: Point[][]
  /** The one the way is of, and everybody on it but the anchor. */
  people: PersonPlace[]
}

/** The points where the lines turn, end or meet, each with the ones it is joined to. */
type Net = Map<string, { joined: Set<string>; point: Point }>

/**
 * Finds the way from everybody to the anchor, by the keys of places (11u): an ancestor goes through each
 * child on the way down, a descendant through each parent on the way up, a sibling through each parent the
 * two share. It is read from the lines that are drawn, so whoever has no line has no way.
 */
export function findWays(layout: TreeLayout): Map<string, Way> {
  const { anchor, partners, siblings } = layout.middle
  const net = joinLines(layout.lines)
  const ways = new Map<string, Way>()

  /** @param through The next ones towards the anchor. Their own ways are found before. */
  function add(place: PersonPlace, through: Place[]) {
    const legs = through.flatMap((next) => {
      const line = findLine(net, place, next)
      const rest = ways.get(placeKey(next)) ?? { lines: [], people: [] }
      return line === undefined ? [] : [{ line, rest }]
    })
    if (legs.length === 0 || legs.length < through.length) return
    ways.set(placeKey(place), {
      lines: legs.flatMap(({ line, rest }) => [line, ...rest.lines]),
      people: [place, ...legs.flatMap(({ rest }) => rest.people)],
    })
  }

  const couples = layout.ancestors.flatMap(({ couples }) => couples)
  for (const { child, places } of couples) {
    for (const place of places.filter(isPerson)) add(place, [child])
  }
  const parents = couples[0]!.places.filter(isPerson)
  for (const place of siblings) add(place, findSharedParents(place, parents))
  for (const place of partners) add(place, [anchor])
  for (const place of layout.descendants.flatMap(({ places }) => places)) {
    add(place, [place.parent])
  }
  return ways
}

/** Two lines meet where one of them ends or turns on the other. Where they only cross, they do not. */
function joinLines(lines: TreeLine[]): Net {
  const net: Net = new Map(
    lines
      .flatMap(({ points }) => points)
      .map((point) => [toKey(point), { joined: new Set(), point }])
  )
  const segments = lines.flatMap(({ points }) =>
    points.slice(1).map((end, index) => [points[index]!, end] as const)
  )
  for (const [start, end] of segments) {
    const onIt = [...net]
      .filter(([, { point }]) => isOn(point, start, end))
      .toSorted(
        ([, first], [, second]) =>
          findDistance(start, first.point) - findDistance(start, second.point)
      )
    for (const [index, [key, { joined }]] of onIt.entries()) {
      const next = onIt[index + 1]
      if (next === undefined) continue
      joined.add(next[0])
      next[1].joined.add(key)
    }
  }
  return net
}

/** The shortest line from one node to another. */
function findLine(net: Net, from: Place, to: Place): Point[] | undefined {
  const lines = [...net.values()]
    .filter(({ point }) => isInNode(point, from))
    .map(({ point }) => ({ length: 0, points: [point] }))
  const reached = new Set<string>()
  while (lines.length > 0) {
    lines.sort((first, second) => second.length - first.length)
    const { length, points } = lines.pop()!
    const last = points.at(-1)!
    const key = toKey(last)
    if (reached.has(key)) continue
    reached.add(key)
    if (isInNode(last, to)) return points
    for (const next of net.get(key)!.joined) {
      const { point } = net.get(next)!
      lines.push({
        length: length + findDistance(last, point),
        points: [...points, point],
      })
    }
  }
  return undefined
}

/** Two sums of the same place may differ far behind the point. */
const toKey = (point: Point) => point.map((value) => value.toFixed(2)).join(" ")

const isWithin = (value: number, first: number, second: number) =>
  value > Math.min(first, second) - 0.01 &&
  value < Math.max(first, second) + 0.01

/** The lines go only up, down and to the sides. */
const isOn = (point: Point, start: Point, end: Point) =>
  isWithin(point[0], start[0], end[0]) && isWithin(point[1], start[1], end[1])

const isInNode = (point: Point, { left, top }: Place) =>
  isOn(point, [left, top], [left + NODE_WIDTH, top + NODE_HEIGHT])

const findDistance = (first: Point, second: Point) =>
  Math.abs(first[0] - second[0]) + Math.abs(first[1] - second[1])