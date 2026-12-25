import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type DeletionSummary } from "../../data/person-deletion.server.ts"
import {
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../../utils/public/relationship-types.ts"
import {
  type TallyLine,
  writeDeleted,
  writeKept,
} from "./deletion-sentences.ts"

const NOTHING: DeletionSummary = {
  relationships: [],
  deletedEvents: [],
  keptEvents: [],
  photos: 0,
  documents: 0,
}

const anna = { first_name: "Anna", last_name: "Nováková" }

const relate = (...types: RelationshipType[]): DeletionSummary => ({
  ...NOTHING,
  relationships: types.map((type) => ({ ...anna, type })),
})

const toText = (lines: TallyLine[]) =>
  lines.map(({ count, details }) =>
    [count, details].filter(Boolean).join(": ").replaceAll("\u00A0", " ")
  )

describe("what the question before a deletion says", () => {
  it("counts the relationships by what they are, always in one order", () => {
    assert.deepEqual(
      toText(writeDeleted(relate("child", "spouse", "parent", "child"))),
      ["4 zapsané vztahy: 1 rodič, 1 manželství, 2 děti"]
    )
    const [all = ""] = toText(writeDeleted(relate(...RELATIONSHIP_TYPES)))
    assert.equal(all.split(", ").length, RELATIONSHIP_TYPES.length)
  })

  it("names the only relative", () => {
    assert.deepEqual(toText(writeDeleted(relate("child"))), [
      "1 zapsaný vztah: dítě Anna Nováková",
    ])
    assert.deepEqual(toText(writeDeleted(relate("ex-spouse"))), [
      "1 zapsaný vztah: bývalé manželství s osobou Anna Nováková",
    ])
  })

  it("writes a repeated type of event once", () => {
    const events = ["Narození", "Stěhování", "Stěhování", "Úmrtí"]
    assert.deepEqual(
      toText(writeDeleted({ ...NOTHING, deletedEvents: events })),
      ["4 události: Narození, 2× Stěhování, Úmrtí"]
    )
    assert.deepEqual(toText(writeKept({ ...NOTHING, keptEvents: events })), [
      "4 události, ke kterým je připojená i jiná osoba: Narození, 2× Stěhování, Úmrtí",
    ])
  })

  it("leaves out what there is none of", () => {
    assert.deepEqual(writeDeleted(NOTHING), [])
    assert.deepEqual(writeKept(NOTHING), [])
    assert.deepEqual(toText(writeKept({ ...NOTHING, documents: 5 })), [
      "5 dokumentů",
    ])
    assert.deepEqual(
      toText(writeKept({ ...NOTHING, photos: 1, documents: 2 })),
      ["1 fotka a 2 dokumenty"]
    )
  })
})