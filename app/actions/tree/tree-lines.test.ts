import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { findCrossings, rankBundles, type TreeLine } from "./tree-lines.ts"

describe("the heights of horizontal lines", () => {
  it("are the same while none runs into another", () => {
    assert.deepEqual(
      rankBundles([
        { stem: 0, ends: [-100, 0] },
        { stem: 200, ends: [100, 300] },
      ]),
      [0, 0]
    )
  })

  it("put a line under the stem it passes", () => {
    const left = { stem: 0, ends: [-500, -300] }
    const right = { stem: 100, ends: [-100, 700] }

    assert.deepEqual(rankBundles([left, right]), [0, 1])
  })

  it("put it under the stem on the other side as well", () => {
    const left = { stem: 0, ends: [-300, 500] }
    const right = { stem: 100, ends: [700, 900] }

    assert.deepEqual(rankBundles([left, right]), [1, 0])
  })

  it("grow by one for each line that runs into the next", () => {
    assert.deepEqual(
      rankBundles([
        { stem: -200, ends: [-900] },
        { stem: -100, ends: [-500] },
        { stem: 0, ends: [-150] },
      ]),
      [0, 1, 2]
    )
  })
})

describe("the crossings of lines", () => {
  const horizontal: TreeLine = {
    kind: "plain",
    points: [
      [-100, 50],
      [100, 50],
    ],
  }
  const vertical = (left: number, from: number, to: number): TreeLine => ({
    kind: "direct",
    points: [
      [left, from],
      [left, to],
    ],
  })

  it("are where one passes through the other", () => {
    assert.deepEqual(findCrossings([horizontal, vertical(0, 0, 80)]), [
      { kind: "direct", left: 0, top: 50 },
    ])
  })

  it("are not where one begins or ends on the other", () => {
    for (const line of [
      vertical(0, 0, 50),
      vertical(0, 50, 80),
      vertical(100, 0, 80),
      vertical(200, 0, 80),
    ]) {
      assert.deepEqual(findCrossings([horizontal, line]), [])
    }
  })
})