import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type PersonInFamily } from "../../data/relationships.server.ts"
import { readDateSpan } from "../../utils/public/date-text.ts"
import { findMarks, findShownMarks } from "./find-marks.ts"
import { DEFAULT_TREE_VIEW } from "./tree-view.ts"

const person = (
  id: string,
  { birth, death, name = id }: Record<string, string | undefined> = {}
): PersonInFamily => {
  const toEvent = (text?: string) =>
    text === undefined ? null : { date: readDateSpan(text)!, place: null }
  return {
    id,
    first_name: name === "" ? null : name,
    last_name: "Zkušební",
    gender: null,
    life: {
      birth: toEvent(birth),
      death: toEvent(death),
      state:
        death === undefined
          ? { kind: "living" }
          : { kind: "deceased", age: null, isUndated: false },
    },
  }
}

describe("the marks of a tree", () => {
  it("say who has no recorded parent", () => {
    const people = [person("with a father"), person("without anybody")]
    const { parentless } = findMarks(people, {
      withParents: new Set(["with a father", "not in the tree"]),
    })
    assert.deepEqual([...parentless], ["without anybody"])
  })

  it("say who has no first name or year", () => {
    const people = [
      person("whole", { birth: "1868", death: "1931" }),
      person("about", { birth: "okolo 1868", death: "1931–1935" }),
      person("living", { birth: "1962" }),
      person("without a name", { birth: "1868", death: "1931", name: "" }),
      person("without a birth", { death: "1931" }),
      person("without a death", { birth: "1868", death: "neznámé" }),
      person("only estimated", { birth: "1868?", death: "1931" }),
      person("living without a birth"),
    ]
    const { incomplete } = findMarks(people, { withParents: new Set() })
    assert.deepEqual(
      [...incomplete],
      [
        "without a name",
        "without a birth",
        "without a death",
        "only estimated",
        "living without a birth",
      ]
    )
  })

  it("are shown when somebody has turned them on", () => {
    const marks = { incomplete: new Set(["a"]), parentless: new Set(["a"]) }
    const find = (id: string, view: object) =>
      findShownMarks(id, marks, { ...DEFAULT_TREE_VIEW, ...view })

    assert.deepEqual(find("a", {}), [])
    assert.deepEqual(find("a", { isIncompleteMarked: true }), ["incomplete"])
    const both = { isIncompleteMarked: true, isParentlessMarked: true }
    assert.deepEqual(find("a", both), ["parentless", "incomplete"])
    assert.deepEqual(find("b", both), [])
  })
})