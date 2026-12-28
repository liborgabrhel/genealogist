import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  findPlace,
  findPoint,
  isLargerThan,
  limitView,
  viewPoint,
} from "./tree-position.ts"

const CANVAS = {
  anchor: { left: 600, top: 300 },
  height: 600,
  size: { width: 1200, height: 600 },
  width: 800,
}
/** In a window lower than the tree. */
const LOW_CANVAS = { ...CANVAS, size: { width: 1200, height: 1000 } }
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

  it("has the person of a smaller tree as near the middle as its edges let it", () => {
    const findAnchor = (left: number) => {
      const anchor = { left, top: 300 }
      const view = { left: 0, top: 0, scale: 0.5 }
      return findPlace({ ...CANVAS, anchor }, view, anchor).left
    }
    // Half of the tree is 600 wide, so there are 200 to spare.
    assert.equal(findAnchor(500), 400)
    assert.equal(findAnchor(200), 300)
    assert.equal(findAnchor(1100), 550)
  })

  it("moves up and down where the tree is higher than the canvas", () => {
    const bottom = limitView(LOW_CANVAS, { left: 0, top: 9999, scale: 1 })
    assert.equal(bottom.top, 400)
    assert.ok(isLargerThan({ ...LOW_CANVAS, width: 1300 }, 1))

    // At 60 % the whole of it is seen, and under it there is as much space as over it.
    const whole = viewPoint(LOW_CANVAS, 0.5, { left: 600, top: 500 }, MIDDLE)
    assert.deepEqual(whole, { left: 0, top: 0, scale: 0.5 })
    assert.ok(!isLargerThan({ ...LOW_CANVAS, width: 1300 }, 0.6))
    assert.deepEqual(
      findPlace(LOW_CANVAS, whole, { left: 600, top: 500 }),
      MIDDLE
    )
  })

  it("knows whether there is anywhere to move", () => {
    assert.ok(isLargerThan(CANVAS, 1))
    assert.ok(!isLargerThan(CANVAS, 0.5))
    assert.ok(!isLargerThan({ ...CANVAS, width: 1300 }, 1))
    assert.ok(isLargerThan({ ...CANVAS, width: 3000 }, 1.25))
  })
})