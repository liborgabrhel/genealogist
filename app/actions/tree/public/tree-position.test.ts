import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  findPlace,
  findPoint,
  isLargerThan,
  limitView,
  viewPoint,
} from "./tree-position.ts"

const CANVAS = { size: { width: 1200, height: 600 }, width: 800 }
const MIDDLE = { left: 400, top: 300 }

describe("the place of a tree in its canvas", () => {
  it("keeps the point under the pointer when the scale changes", () => {
    const place = { left: 200, top: 250 }
    const view = { left: 150, top: 0, scale: 1 }
    const point = findPoint(CANVAS, view, place)
    assert.deepEqual(point, { left: 350, top: 250 })

    const next = viewPoint(CANVAS, 2, point, place)
    assert.deepEqual(next, { left: 500, top: 250, scale: 2 })
    assert.deepEqual(findPlace(CANVAS, next, point), place)
  })

  it("stops at the edges of the tree", () => {
    const corner = { left: 0, top: 0 }
    assert.deepEqual(viewPoint(CANVAS, 1, corner, MIDDLE), {
      left: 0,
      top: 0,
      scale: 1,
    })
    assert.deepEqual(limitView(CANVAS, { left: 9999, top: 9999, scale: 2 }), {
      left: 1600,
      top: 600,
      scale: 2,
    })
  })

  it("has a smaller tree in the middle", () => {
    const view = viewPoint(CANVAS, 0.5, { left: 0, top: 0 }, MIDDLE)
    assert.deepEqual(view, { left: 0, top: 0, scale: 0.5 })
    assert.deepEqual(findPlace(CANVAS, view, { left: 600, top: 300 }), MIDDLE)
  })

  it("knows whether there is anywhere to move", () => {
    assert.ok(isLargerThan(CANVAS, 1))
    assert.ok(!isLargerThan(CANVAS, 0.5))
    assert.ok(!isLargerThan({ ...CANVAS, width: 1300 }, 1))
    assert.ok(isLargerThan({ ...CANVAS, width: 3000 }, 1.25))
  })
})