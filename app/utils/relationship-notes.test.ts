import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type PersonLife } from "../data/person-lives.server.ts"
import { readDateSpan } from "./public/date-text.ts"
import { RELATIONSHIP_TYPES } from "./public/relationship-types.ts"
import { findNotes, type SavedRelationship } from "./relationship-notes.ts"

const TODAY = Temporal.PlainDate.from("2026-12-25")

function person(id: string, birth: string | null, isLiving = true) {
  const state: PersonLife["state"] = isLiving
    ? { kind: "living" }
    : { kind: "deceased", age: null, isUndated: true }
  const life: PersonLife = {
    birth: birth === null ? null : { date: readDateSpan(birth)!, place: null },
    death: null,
    state,
  }
  return { id, life }
}

const note = (saved: Partial<SavedRelationship>) =>
  findNotes({ hasWedding: false, people: [], type: "sibling", ...saved }, TODAY)

describe("the notes about a saved relationship", () => {
  it("miss a wedding only at a marriage, a former one too", () => {
    for (const type of RELATIONSHIP_TYPES) {
      const isMarriage = type === "spouse" || type === "ex-spouse"
      assert.equal(note({ type }).length, isMarriage ? 1 : 0, type)
      assert.deepEqual(note({ hasWedding: true, type }), [])
    }
  })

  it("tell whom the child has got as a sibling", () => {
    const none = { sibling: [], "half-sibling": [], "step-sibling": [] }
    const siblings = { ...none, "half-sibling": ["jan"], sibling: ["petr"] }
    const tell = (child: Omit<SavedRelationship["child"] & {}, "id">) =>
      note({ child: { id: "anna", ...child }, type: "parent" })

    const isNew = { kind: "new-siblings", childId: "anna", siblings }
    const isDoubtful = {
      kind: "doubtful-siblings",
      childId: "anna",
      siblingIds: ["eva"],
    }
    assert.deepEqual(tell({ doubtfulIds: [], siblings: none }), [])
    assert.deepEqual(tell({ doubtfulIds: [], siblings }), [isNew])
    assert.deepEqual(tell({ doubtfulIds: ["eva"], siblings: none }), [
      isDoubtful,
    ])
    assert.deepEqual(tell({ doubtfulIds: ["eva"], siblings }), [
      isNew,
      isDoubtful,
    ])
  })

  it("name the living who were certainly born 105 years ago or more", () => {
    const listLong = (...people: ReturnType<typeof person>[]) =>
      note({ people }).map((one) => "personId" in one && one.personId)

    assert.deepEqual(
      listLong(person("karel", "1902"), person("eva", "25. 12. 1921")),
      ["karel", "eva"]
    )
    assert.deepEqual(listLong(person("eva", "26. 12. 1921")), [])
    assert.deepEqual(listLong(person("eva", "1921")), [])
    assert.deepEqual(listLong(person("eva", "1920")), ["eva"])
    assert.deepEqual(listLong(person("karel", "1902", false)), [])
    for (const unsure of ["okolo 1850", "1850?", "neznámé", null]) {
      assert.deepEqual(listLong(person("karel", unsure)), [], `${unsure}`)
    }
  })
})