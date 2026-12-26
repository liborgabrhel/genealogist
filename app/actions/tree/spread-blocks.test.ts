import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { spreadBlocks } from "./spread-blocks.ts"

describe("blocks beside each other", () => {
  const block = (wanted: number, width = 100) => ({ wanted, width })

  it("stand where they want to when there is room", () => {
    assert.deepEqual(spreadBlocks([block(0), block(500)], 20), [0, 500])
  })

  it("step aside by the same distance when there is none", () => {
    assert.deepEqual(spreadBlocks([block(-10), block(10)], 20), [-60, 60])
  })

  it("push along whoever stands behind the next one", () => {
    const middles = spreadBlocks([block(0), block(0), block(90)], 20)

    assert.deepEqual(middles, [-90, 30, 150])
  })

  it("keep the gap between blocks of different widths", () => {
    const [first, second] = spreadBlocks([block(0, 300), block(0, 100)], 40)

    assert.equal(second! - 50 - (first! + 150), 40)
  })

  it("are nowhere when there are none", () => {
    assert.deepEqual(spreadBlocks([], 20), [])
  })
})