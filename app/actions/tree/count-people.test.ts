import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { countPeople } from "./count-people.ts"
import { layOutTree } from "./tree-layout.ts"
import { TREES } from "./tree-samples.ts"

const count = (name: string) => {
  const tree = TREES[name]!
  return countPeople(layOutTree(tree), tree.anchor.id)
}

describe("the persons in a tree", () => {
  it("are those who have a node, with the anchor", () => {
    assert.equal(count("nobody"), 1)
    // Three of the seven siblings, two parents, three grandparents, the wife and two children.
    assert.equal(count("the tree of 11a"), 12)
  })

  it("are counted once wherever they stand", () => {
    assert.equal(count("somebody who is their own ancestor"), 3)
  })
})
