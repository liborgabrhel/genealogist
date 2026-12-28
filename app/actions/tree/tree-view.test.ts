import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { DEFAULT_TREE_VIEW, hrefToTree, readTreeView } from "./tree-view.ts"

const read = (search: string) =>
  readTreeView(new URL(`http://localhost/tree/anna${search}`))

describe("the view of a tree", () => {
  it("is read from the address it was written into", () => {
    for (const ancestors of [1, 2, 3, 4]) {
      for (const descendants of [1, 2, 3]) {
        const view = { ancestors, descendants }
        const { search } = new URL(hrefToTree("anna", view), "http://localhost")
        assert.deepEqual(read(search), view)
      }
    }
  })

  it("is the default where the address says nothing that makes sense", () => {
    for (const value of ["", "0", "-1", "1.5", "9", "all", "Infinity"]) {
      assert.deepEqual(
        read(`?ancestors=${value}&descendants=${value}`),
        DEFAULT_TREE_VIEW
      )
    }
    assert.deepEqual(read("?ancestors=4"), { ancestors: 4, descendants: 1 })
  })

  it("is not written into the address when it is the default", () => {
    assert.equal(hrefToTree("anna", DEFAULT_TREE_VIEW), "/tree/anna")
    assert.equal(
      hrefToTree("anna", { ancestors: 2, descendants: 3 }),
      "/tree/anna?descendants=3"
    )
  })
})