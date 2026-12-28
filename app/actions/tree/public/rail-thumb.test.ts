import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { measureThumb, toScroll } from "./rail-thumb.ts"

const area = { height: 600, scrollHeight: 900, scrollTop: 0 }

describe("the thumb of a scrollbar", () => {
  it("is as long as the part that is seen and goes from edge to edge", () => {
    assert.deepEqual(measureThumb(area), { height: 400, top: 0 })
    assert.deepEqual(measureThumb({ ...area, scrollTop: 300 }), {
      height: 400,
      top: 200,
    })
  })

  it("can be caught however long the area is", () => {
    assert.deepEqual(
      measureThumb({ height: 600, scrollHeight: 60_600, scrollTop: 60_000 }),
      { height: 44, top: 556 }
    )
  })

  it("is not there when everything is seen", () => {
    assert.equal(measureThumb({ ...area, scrollHeight: 600 }), null)
    assert.equal(measureThumb({ ...area, scrollHeight: 601 }), null)
  })

  it("takes the area along", () => {
    assert.equal(toScroll(200, area), 300)
    assert.equal(toScroll(-20, area), -30)
  })
})