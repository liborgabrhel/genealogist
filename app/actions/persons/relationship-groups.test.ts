import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Gender } from "../../data/genders.ts"
import {
  type Relative,
  type Relatives,
  type Sibling,
} from "../../data/relationships.server.ts"
import {
  findNextElementId,
  findSiblingParents,
  writeSiblingReasons,
} from "./relationship-groups.ts"

const NOBODY: Relatives = {
  parents: [],
  partners: [],
  children: [],
  siblings: [],
  stepParents: [],
  stepChildren: [],
  stepSiblings: [],
}

const written = (id: string) => ({ id, relationshipId: `row-${id}` })
const parent = (first_name: string, gender: Gender | null = "male") =>
  ({ id: first_name, first_name, gender, last_name: "Hájek" }) as Relative

const PARENTS = [parent("Antonín"), parent("Vilém"), parent("Růžena", "female")]

describe("why somebody is a sibling", () => {
  const write = (
    sibling: Partial<Sibling>,
    relatives: Partial<Relatives> = {}
  ) =>
    writeSiblingReasons(
      {
        first_name: "Eva",
        last_name: "Malá",
        type: "sibling",
        joiningParentIds: [],
        sharedParentIds: [],
        ...sibling,
      } as Sibling,
      { ...NOBODY, ...relatives },
      "Jan Hájek"
    )

  it("names the shared parents unless they are the only two there are", () => {
    assert.deepEqual(
      write(
        { sharedParentIds: ["Antonín", "Vilém"] },
        { parents: PARENTS.slice(0, 2) }
      ),
      ["oba rodiče společní"]
    )
    assert.deepEqual(
      write({ sharedParentIds: ["Antonín", "Růžena"] }, { parents: PARENTS }),
      ["společní rodiče: Antonín Hájek, Růžena Hájek"]
    )
  })

  it("says what is known of the other parents of who shares only one", () => {
    const sharedParentIds = ["Vilém"]
    const isHalf = { sharedParentIds, type: "half-sibling" as const }
    assert.deepEqual(write(isHalf, { parents: PARENTS }), [
      "společný rodič: Vilém Hájek, další rodiče se liší",
    ])
    assert.deepEqual(write({ sharedParentIds }, { parents: PARENTS }), [
      "společný rodič: Vilém Hájek, další rodič neuveden",
    ])
    assert.deepEqual(
      write({ sharedParentIds }, { parents: [parent("Vilém")] }),
      ["společný rodič: Vilém Hájek"]
    )
  })

  it("tells of each who joins stepsiblings whose parent they are", () => {
    assert.deepEqual(
      write(
        {
          joiningParentIds: ["Alex", "Hana", "Antonín"],
          type: "step-sibling",
        },
        {
          parents: PARENTS,
          stepParents: [parent("Hana", "female"), parent("Alex", null)],
        }
      ),
      [
        "Antonín Hájek, otec osoby Jan Hájek a nevlastní otec osoby Eva Malá",
        "Hana Hájek, matka osoby Eva Malá a nevlastní matka osoby Jan Hájek",
        "Alex Hájek, rodič osoby Eva Malá a nevlastní rodič osoby Jan Hájek",
      ]
    )
    assert.deepEqual(write({}), [])
  })

  it("finds each parent of all of them once, in the order of the cards", () => {
    const siblings = [
      { joiningParentIds: [], sharedParentIds: ["Růžena"] },
      { joiningParentIds: ["Hana"], sharedParentIds: [] },
      { joiningParentIds: [], sharedParentIds: ["Růžena", "Antonín"] },
    ] as unknown as Sibling[]
    // Somebody may be written down as both a parent and a step-parent.
    const stepParents = [parent("Antonín"), parent("Hana", "female")]
    assert.deepEqual(
      findSiblingParents(siblings, { parents: PARENTS, stepParents }).map(
        ({ id }) => id
      ),
      ["Antonín", "Růžena", "Hana"]
    )
  })
})

describe("the groups of relationships", () => {
  it("know whose name takes the focus of a relationship that is deleted", () => {
    const relatives = {
      ...NOBODY,
      parents: [written("a")],
      children: [written("b"), written("c"), written("d")],
      siblings: [
        { ...written("e"), joiningParentIds: [], sharedParentIds: ["a"] },
        { ...written("f"), joiningParentIds: [], sharedParentIds: [] },
        { ...written("g"), joiningParentIds: ["a"], sharedParentIds: [] },
      ],
    } as unknown as Relatives
    const next = (id: string) => findNextElementId(relatives, `row-${id}`)
    assert.equal(next("b"), "relationship-row-c")
    assert.equal(next("d"), "relationship-row-c")
    // The only one of a group leaves it to the title of the page.
    assert.equal(next("a"), undefined)
    assert.equal(next("e"), "sibling-e")
    assert.equal(next("f"), "relationship-row-g")
    // They are still there, among the stepsiblings.
    assert.equal(next("g"), "sibling-g")
    assert.equal(next("nobody"), undefined)

    const derived = { ...relatives.siblings[0]!, relationshipId: null }
    const last = [derived, relatives.siblings[1]!]
    assert.equal(
      findNextElementId({ ...relatives, siblings: last }, "row-f"),
      "sibling-e"
    )
  })
})