import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findWays } from "./find-ways.ts"
import {
  layOutTree,
  type PersonPlace,
  placeKey,
  type TreeLayout,
} from "./tree-layout.ts"
import { NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"
import { father, plant, sibling, TREES } from "./tree-samples.ts"

const listPeople = ({
  ancestors,
  descendants,
  middle,
}: TreeLayout): PersonPlace[] =>
  [
    ...ancestors.flatMap(({ couples }) =>
      couples.flatMap(({ places }) => places)
    ),
    ...middle.siblings,
    ...middle.partners,
    ...descendants.flatMap(({ places }) => places),
  ].filter((place) => place.kind === "person")

/** Through whom each way goes, by the id of whoever it is of. */
function readWays(name: string) {
  const layout = layOutTree(TREES[name]!)
  const ways = findWays(layout)
  return new Map(
    listPeople(layout).map((place) => [
      place.person.id,
      ways
        .get(placeKey(place))
        ?.people.slice(1)
        .map(({ person }) => person.id),
    ])
  )
}

describe("the way to the anchor", () => {
  it("leads through whoever is between the two", () => {
    const ways = readWays("the tree of 11a")
    assert.deepEqual(ways.get("father"), [])
    assert.deepEqual(ways.get("wife"), [])
    assert.deepEqual(ways.get("daughter"), [])
    assert.deepEqual(ways.get("Terezie"), ["father"])
    assert.deepEqual(ways.get("Václav"), ["mother"])
    assert.deepEqual(ways.get("sibling 0"), ["father", "mother"])
  })

  it("goes only through the parents a sibling shares", () => {
    const ways = readWays("three parents and half-siblings")
    assert.deepEqual(ways.get("of the second"), ["second"])
    assert.deepEqual(ways.get("of two"), ["first", "mother"])
    assert.equal(ways.get("written down"), undefined)
  })

  it("leads through every generation between the two", () => {
    assert.deepEqual(
      readWays("four generations up through one side, with gaps").get("first"),
      ["over a", "a", "mother"]
    )
    const ways = readWays("three generations down, unlike in number")
    assert.deepEqual(ways.get("great 4"), ["grandchild 0 4", "child 0"])
    assert.deepEqual(ways.get("grandchild 2"), ["child 2"])
  })

  it("is of a place, so an ancestor from both sides has two", () => {
    const layout = layOutTree(
      plant(
        { parents: [father("first"), father("second")] },
        { first: [father("same")], second: [father("same")] }
      )
    )
    const ways = findWays(layout)
    assert.deepEqual(
      listPeople(layout)
        .filter(({ person }) => person.id === "same")
        .map((place) => ways.get(placeKey(place))!.people[1]!.person.id),
      ["first", "second"]
    )
  })

  it("is not there for a sibling of nobody", () => {
    const layout = layOutTree(plant({ siblings: [sibling("alone")] }))
    assert.equal(findWays(layout).size, 0)
  })

  for (const [name, tree] of Object.entries(TREES)) {
    it(`runs from node to node along the lines, ${name}`, () => {
      const layout = layOutTree(tree)
      const { anchor } = layout.middle
      const ways = findWays(layout)
      const isAt = (
        [left, top]: [number, number],
        place: { left: number; top: number }
      ) =>
        left >= place.left - 0.01 &&
        left <= place.left + NODE_WIDTH + 0.01 &&
        top >= place.top - 0.01 &&
        top <= place.top + NODE_HEIGHT + 0.01

      for (const place of listPeople(layout)) {
        const { person } = place
        const way = ways.get(placeKey(place))
        const hasLine =
          !("sharedParentIds" in person) ||
          layout.ancestors[0]!.couples[0]!.places.some(
            (parent) =>
              parent.kind === "person" &&
              (person.sharedParentIds as string[]).includes(parent.person.id)
          )
        assert.equal(way !== undefined, hasLine, person.id)
        if (way === undefined) continue

        for (const line of way.lines) {
          const [start, end] = [line[0]!, line.at(-1)!]
          assert.ok(way.people.some((other) => isAt(start, other)))
          assert.ok([anchor, ...way.people].some((other) => isAt(end, other)))
          // Nobody else is passed on the way.
          for (const other of listPeople(layout)) {
            if (way.people.includes(other)) continue
            assert.ok(
              !line.some((point) => isAt(point, other)),
              `${person.id} by ${other.person.id}`
            )
          }
        }
        assert.ok(way.lines.some((line) => isAt(line.at(-1)!, anchor)))
      }
    })
  }
})