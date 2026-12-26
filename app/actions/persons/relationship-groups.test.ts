import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  type Relative,
  type Relatives,
} from "../../data/relationships.server.ts"
import { findNextElementId, writeSharedParents } from "./relationship-groups.ts"

const NOBODY: Relatives = {
  parents: [],
  partners: [],
  children: [],
  siblings: [],
  stepParents: [],
  stepChildren: [],
}

const written = (id: string) => ({ id, relationshipId: `row-${id}` })
const parent = (first_name: string) =>
  ({ id: first_name, first_name, last_name: "Hájek" }) as Relative

describe("the groups of relationships", () => {
  it("names the shared parents unless they are the only two there are", () => {
    const parents = ["Antonín", "Vilém", "Růžena"].map(parent)
    assert.equal(
      writeSharedParents(["Antonín", "Vilém"], parents.slice(0, 2)),
      "oba rodiče společní"
    )
    assert.equal(
      writeSharedParents(["Antonín", "Růžena"], parents),
      "společní rodiče: Antonín Hájek, Růžena Hájek"
    )
    assert.equal(
      writeSharedParents(["Vilém"], parents.slice(0, 2)),
      "společný rodič: Vilém Hájek"
    )
  })

  it("know whose name takes the focus of a relationship that is deleted", () => {
    const relatives = {
      ...NOBODY,
      parents: [written("a")],
      children: [written("b"), written("c"), written("d")],
      siblings: [
        { ...written("e"), sharedParentIds: ["a"] },
        { ...written("f"), sharedParentIds: [] },
      ],
    } as unknown as Relatives
    const next = (id: string) => findNextElementId(relatives, `row-${id}`)
    assert.equal(next("b"), "relationship-row-c")
    assert.equal(next("d"), "relationship-row-c")
    // The only one of a group leaves it to the title of the page.
    assert.equal(next("a"), undefined)
    assert.equal(next("e"), "sibling-e")
    assert.equal(next("f"), "relationship-row-e")
    assert.equal(next("nobody"), undefined)

    const derived = { ...relatives.siblings[0]!, relationshipId: null }
    const last = [derived, relatives.siblings[1]!]
    assert.equal(
      findNextElementId({ ...relatives, siblings: last }, "row-f"),
      "sibling-e"
    )
  })
})