import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findContinuations } from "./find-continuations.ts"
import { layOutTree, placeKey } from "./tree-layout.ts"
import { child, father, mother, plant } from "./tree-samples.ts"

const tree = plant(
  { parents: [father(), mother()], children: [child("son"), child("other")] },
  { father: [father("Antonín")], mother: [] }
)

const find = (beyond: { children?: string[]; parents?: string[] }) =>
  findContinuations(layOutTree(tree), {
    beyond: {
      children: new Set(beyond.children),
      parents: new Set(beyond.parents),
    },
    range: tree.range,
  }).map(({ place, type }) => [type, place.person.id])

describe("where the archive goes on past the tree", () => {
  it("is over the highest generation and under the lowest", () => {
    assert.deepEqual(find({ children: ["son"], parents: ["Antonín"] }), [
      ["parent", "Antonín"],
      ["child", "son"],
    ])
  })

  it("is not where the tree has them itself, nor over an empty place", () => {
    assert.deepEqual(find({ parents: ["father", "mother", "anchor"] }), [])
  })

  it("is nowhere when a generation is missing", () => {
    const short = plant({ parents: [father()] }, { father: [] })
    const layout = layOutTree(short)
    const beyond = {
      children: new Set(["father"]),
      parents: new Set(["father"]),
    }
    assert.deepEqual(findContinuations(layout, { ...short, beyond }), [])
  })

  it("is at every place of whoever stands there twice", () => {
    const twice = plant(
      { parents: [father(), mother()] },
      { father: [father("Antonín")], mother: [father("Antonín")] }
    )
    const found = findContinuations(layOutTree(twice), {
      beyond: { children: new Set(), parents: new Set(["Antonín"]) },
      range: twice.range,
    })
    assert.equal(new Set(found.map(({ place }) => placeKey(place))).size, 2)
  })
})