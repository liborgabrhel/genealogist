import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Gender } from "../data/genders.ts"
import { readDateSpan } from "./public/date-text.ts"
import { findWarnings, writeWarningKey } from "./relationship-warnings.ts"

type Pair = {
  gender?: Gender
  parentIds?: string[]
  /** When every one of the parents was born. */
  parentsBirth?: string
  stepParentIds?: string[]
}

function warn(
  parentBirth: string | null,
  childBirth: string | null,
  { gender, parentIds = [], parentsBirth, stepParentIds = [] }: Pair = {}
) {
  const read = (text: string | null) =>
    text === null ? null : readDateSpan(text)!
  const parents = parentIds.map((id) => ({
    id,
    birth: read(parentsBirth ?? null),
    death: null,
  }))
  return findWarnings({
    parent: { id: "josef", gender: gender ?? null, birth: read(parentBirth) },
    child: { id: "anna", birth: read(childBirth), parents, stepParentIds },
  })
}

const listKinds = (...pair: Parameters<typeof warn>) =>
  warn(...pair).map(({ kind }) => kind)

describe("the births of a parent and a child", () => {
  it("warn of a parent born after the child", () => {
    assert.deepEqual(listKinds("1902", "1872"), ["younger-parent"])
    assert.deepEqual(listKinds("2. 1. 1902", "1. 1. 1902"), ["younger-parent"])
  })

  it("warn of a parent who cannot have been fifteen", () => {
    assert.deepEqual(listKinds("1902", "1902"), ["young-parent"])
    assert.deepEqual(listKinds("1902", "1916"), ["young-parent"])
    assert.deepEqual(listKinds("2. 5. 1902", "1. 5. 1917"), ["young-parent"])
    assert.deepEqual(listKinds("1902", "1917"), [])
    assert.deepEqual(listKinds("2. 5. 1902", "2. 5. 1917"), [])
  })

  it("warn of a parent who must have been too old, a mother sooner", () => {
    const old = ["old-parent"]
    assert.deepEqual(listKinds("1850", "1906", { gender: "female" }), [])
    assert.deepEqual(listKinds("1850", "1907", { gender: "female" }), old)
    assert.deepEqual(listKinds("1850", "1907", { gender: "male" }), [])
    for (const gender of ["male", undefined] as const) {
      assert.deepEqual(listKinds("1850", "1931", { gender }), [])
      assert.deepEqual(listKinds("1850", "1932", { gender }), old)
    }
  })

  it("say how old the parent can have been", () => {
    const [warning] = warn("1902", "1914")
    assert.ok(warning?.kind === "young-parent")
    assert.deepEqual(warning.ages, { lowest: 11, highest: 12 })
  })

  it("warn of nothing that is not certain", () => {
    for (const unsure of ["okolo 1902", "1902?", "neznámé", "1902–?", null]) {
      assert.deepEqual(listKinds(unsure, "1800"), [], `parent ${unsure}`)
      assert.deepEqual(listKinds("1990", unsure), [], `child ${unsure}`)
    }
    assert.deepEqual(listKinds("1838–1842", "1840"), ["young-parent"])
    assert.deepEqual(listKinds("1838–1842", "1853"), [])
  })
})

describe("the parents of a child", () => {
  it("warn from the third one on", () => {
    const parentIds = ["jan", "marie"]
    assert.deepEqual(listKinds(null, null, { parentIds: ["jan"] }), [])
    assert.deepEqual(listKinds(null, null, { parentIds }), ["third-parent"])
    assert.deepEqual(listKinds("1902", "1872", { parentIds }), [
      "younger-parent",
      "third-parent",
    ])
  })

  it("are counted without the one that is checked", () => {
    const parentIds = ["jan", "josef"]
    assert.deepEqual(listKinds(null, null, { parentIds }), [])
  })

  it("offer a step-parent unless that is saved too", () => {
    const parentIds = ["jan", "marie"]
    for (const [stepParentIds, canBeStep] of [
      [["karel"], true],
      [["josef"], false],
    ] as const) {
      const [warning] = warn(null, null, {
        parentIds,
        stepParentIds: [...stepParentIds],
      })
      assert.ok(warning?.kind === "third-parent")
      assert.equal(warning.canBeStep, canBeStep)
    }
  })
})

describe("the key of a warning", () => {
  it("is the same for the same words and no other", () => {
    const write = (...pair: Parameters<typeof warn>) =>
      writeWarningKey(warn(...pair)[0]!)

    assert.equal(write("1902", "1872"), write("1902", "1872"))
    assert.notEqual(write("1902", "1872"), write("1903", "1872"))
    assert.notEqual(
      write(null, null, { parentIds: ["jan", "marie"] }),
      write(null, null, { parentIds: ["jan", "ludmila"] })
    )
    // The years of the parents are read as well.
    const parentIds = ["jan", "marie"]
    assert.notEqual(
      write(null, null, { parentIds, parentsBirth: "1902" }),
      write(null, null, { parentIds, parentsBirth: "1903" })
    )
  })
})