import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findNodeIds } from "./node-ids.ts"
import { layOutTree } from "./tree-layout.ts"
import { TREES } from "./tree-samples.ts"

const listIds = (name: string) => [
  ...findNodeIds(layOutTree(TREES[name]!)).values(),
]

describe("the ids of the nodes", () => {
  it("say how to get there from the anchor", () => {
    assert.deepEqual(listIds("the tree of 11a"), [
      "tree-anchor",
      "tree-parent-father",
      "tree-parent-mother",
      "tree-parent-father_Antonín",
      "tree-parent-father_Terezie",
      "tree-parent-mother_Václav",
      "tree-child-son",
      "tree-child-daughter",
    ])
  })

  it("are different for each place of the same person", () => {
    for (const name of Object.keys(TREES)) {
      const ids = listIds(name)
      assert.equal(new Set(ids).size, ids.length, name)
    }
  })
})