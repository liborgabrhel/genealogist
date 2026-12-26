import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findSiblings, type ParentLink, readFamily } from "./sibling-kinds.ts"

/** Each child with their parents, and after `/` their step-parents: `{ jan: "otec matka / macecha" }`. */
function toFamily(children: Record<string, string>) {
  const toIds = (text = "") => text.split(" ").filter(Boolean)
  return readFamily(
    Object.entries(children).flatMap(([childId, text]): ParentLink[] => {
      const [parents, stepParents] = text.split("/")
      return [
        ...toIds(parents).map((parentId) => ({
          childId,
          isStep: false,
          parentId,
        })),
        ...toIds(stepParents).map((parentId) => ({
          childId,
          isStep: true,
          parentId,
        })),
      ]
    })
  )
}

/** The kind from both sides, which has to be the same. */
function kindOf(
  children: Record<string, string>,
  first = "jan",
  second = "eva"
) {
  const family = toFamily(children)
  const kind = findSiblings(first, family).get(second)?.kind
  assert.equal(findSiblings(second, family).get(first)?.kind, kind)
  return kind
}

describe("the kind of a sibling", () => {
  it("is a sibling with both parents shared", () => {
    assert.equal(kindOf({ jan: "otec matka", eva: "otec matka" }), "sibling")
  })

  it("is a half-sibling when each has another parent beside the shared one", () => {
    assert.equal(
      kindOf({ jan: "otec matka", eva: "otec druha" }),
      "half-sibling"
    )
  })

  it("is not guessed while either misses a parent", () => {
    assert.equal(kindOf({ jan: "otec", eva: "otec" }), "sibling")
    assert.equal(kindOf({ jan: "otec matka", eva: "otec" }), "sibling")
    assert.equal(kindOf({ jan: "otec", eva: "otec matka" }), "sibling")
  })

  it("is a sibling with two parents shared, whoever is the third", () => {
    assert.equal(
      kindOf({ jan: "otec matka adoptivni", eva: "otec matka" }),
      "sibling"
    )
    assert.equal(
      kindOf({ jan: "otec matka adoptivni", eva: "matka adoptivni jiny" }),
      "sibling"
    )
    assert.equal(
      kindOf({ jan: "otec matka adoptivni", eva: "adoptivni jina" }),
      "half-sibling"
    )
  })

  it("is a stepsibling when a parent of one is a step-parent of the other", () => {
    assert.equal(
      kindOf({ jan: "otec / macecha", eva: "macecha" }),
      "step-sibling"
    )
  })

  it("is not a stepsibling with a parent shared", () => {
    assert.equal(
      kindOf({ jan: "otec / macecha", eva: "otec macecha" }),
      "sibling"
    )
    assert.equal(
      kindOf({ jan: "otec matka / otec", eva: "otec druha" }),
      "half-sibling"
    )
  })

  it("is none of those who only have the same step-parent", () => {
    assert.equal(
      kindOf({ jan: "otec / macecha", eva: "jiny / macecha" }),
      undefined
    )
  })

  it("is none between a parent and a child", () => {
    // The stepfather is the father of the child too.
    assert.equal(kindOf({ jan: "matka / otcim", eva: "jan otcim" }), undefined)
  })

  it("is nobody to themselves", () => {
    const family = toFamily({ jan: "otec / otec" })
    assert.equal(findSiblings("jan", family).size, 0)
  })
})

describe("the parents that make somebody a sibling", () => {
  it("are those both have", () => {
    const family = toFamily({ jan: "otec matka", eva: "matka otec" })
    assert.deepEqual(findSiblings("jan", family).get("eva"), {
      kind: "sibling",
      sharedParentIds: ["otec", "matka"],
      joiningParentIds: [],
    })
  })

  it("are of stepsiblings those who join them from either side, each once", () => {
    const family = toFamily({
      jan: "otec / macecha",
      eva: "macecha jiny / otec",
    })
    assert.deepEqual(findSiblings("jan", family).get("eva"), {
      kind: "step-sibling",
      sharedParentIds: [],
      joiningParentIds: ["macecha", "otec"],
    })
  })
})