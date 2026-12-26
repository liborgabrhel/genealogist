import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Direction, findNeighbors } from "./find-neighbors.ts"
import { layOutTree, type PersonPlace, placeKey } from "./tree-layout.ts"
import {
  child,
  father,
  mother,
  partner,
  plant,
  sibling,
  TREES,
} from "./tree-samples.ts"

/** Where an arrow leads, as the ids of people. */
function walk(tree: Parameters<typeof layOutTree>[0]) {
  const layout = layOutTree(tree)
  const { anchor, partners, siblings } = layout.middle
  const places = [
    ...(layout.grandparents?.couples.flatMap(({ places }) => places) ?? []),
    ...layout.parents.places,
    ...siblings,
    ...partners,
    ...(layout.children?.places ?? []),
  ].filter((place): place is PersonPlace => place.kind === "person")
  const ids = new Map([
    [placeKey(anchor), "anchor"],
    ...places.map((place) => [placeKey(place), place.person.id] as const),
  ])
  const neighbors = findNeighbors(layout)
  return (from: string, direction: Direction) => {
    const [key] = [...ids].find(([, id]) => id === from)!
    const next = neighbors.get(key)?.[direction]
    return next === undefined ? undefined : ids.get(next)
  }
}

describe("the arrow keys", () => {
  const go = walk(TREES["the tree of 11a"]!)

  it("lead from the anchor to everybody around", () => {
    assert.equal(go("anchor", "up"), "father")
    assert.equal(go("anchor", "down"), "son")
    assert.equal(go("anchor", "left"), "sibling 2")
    assert.equal(go("anchor", "right"), "wife")
  })

  it("lead up to the parents and down to the children", () => {
    assert.equal(go("father", "up"), "Antonín")
    assert.equal(go("mother", "up"), "Václav")
    assert.equal(go("mother", "down"), "anchor")
    assert.equal(go("Terezie", "down"), "father")
    assert.equal(go("Václav", "down"), "mother")
    assert.equal(go("daughter", "up"), "anchor")
    assert.equal(go("wife", "down"), "son")
    assert.equal(go("sibling 0", "up"), "father")
  })

  it("lead along the row, over an empty place and to the other couple", () => {
    assert.equal(go("father", "right"), "mother")
    assert.equal(go("Terezie", "right"), "Václav")
    assert.equal(go("sibling 2", "right"), "anchor")
    assert.equal(go("wife", "left"), "anchor")
    assert.equal(go("daughter", "left"), "son")
  })

  it("lead nowhere at the edge and where no line does", () => {
    assert.equal(go("Václav", "right"), undefined)
    assert.equal(go("Antonín", "left"), undefined)
    assert.equal(go("Antonín", "up"), undefined)
    assert.equal(go("sibling 0", "left"), undefined)
    assert.equal(go("sibling 0", "down"), undefined)
    assert.equal(go("wife", "up"), undefined)
    assert.equal(go("son", "down"), undefined)
  })

  it("lead up only to a parent a sibling shares", () => {
    const go = walk(TREES["three parents and half-siblings"]!)
    assert.equal(go("of the second", "up"), "second")
    assert.equal(go("of two", "up"), "first")
    assert.equal(go("written down", "up"), undefined)
    assert.equal(go("written down", "right"), "anchor")
  })

  it("lead from each partner to the children of the two", () => {
    const go = walk(
      plant(
        {
          partners: [partner("first"), partner("second"), partner("third")],
          children: [child("alone"), child("elder"), child("younger")],
        },
        {
          alone: [father("anchor")],
          elder: [father("anchor"), partner("first")],
          younger: [father("anchor"), partner("second")],
        }
      )
    )
    assert.equal(go("anchor", "down"), "alone")
    assert.equal(go("first", "down"), "elder")
    assert.equal(go("second", "down"), "younger")
    assert.equal(go("third", "down"), undefined)
  })

  it("lead nowhere from somebody alone, nor up to empty places", () => {
    const go = walk(plant({ siblings: [sibling("written down")] }))
    assert.equal(go("anchor", "up"), undefined)
    assert.equal(go("anchor", "right"), undefined)
    const withMother = walk(plant({ parents: [mother()] }))
    assert.equal(withMother("anchor", "up"), "mother")
    assert.equal(withMother("mother", "left"), undefined)
  })
})