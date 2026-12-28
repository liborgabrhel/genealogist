import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakePerson,
} from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { findFamilyTree } from "./family-tree.server.ts"

const person = (key: string, ...parents: string[]): FakePerson => ({
  key,
  firstName: key,
  lastName: "Zkušební",
  isAlive: false,
  parents,
})

const idsOf = (people: { id: string }[] = []) =>
  people.map(({ id }) => id).toSorted()

describe("the family tree", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  const write = (
    persons: FakePerson[],
    relationships: FakeArchive["relationships"] = []
  ) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons,
      relationships,
    })

  const find = async (id: string, ancestors = 2, descendants = 1) =>
    (await findFamilyTree(connection.database, id, { ancestors, descendants }))!

  describe("of one line", () => {
    beforeEach(() =>
      write([
        person("4 up"),
        person("3 up", "4 up"),
        person("2 up", "3 up"),
        person("1 up", "2 up"),
        person("anchor", "1 up"),
        person("1 down", "anchor"),
        person("2 down", "1 down"),
        person("3 down", "2 down"),
      ])
    )

    for (const [ancestors, descendants] of [
      [1, 1],
      [2, 1],
      [4, 3],
    ] as const) {
      it(`has ${ancestors} generations up and ${descendants} down`, async () => {
        const tree = await find("anchor", ancestors, descendants)
        const { anchor, childrenOf, parentsOf, relatives } = tree

        assert.equal(anchor.first_name, "anchor")
        assert.deepEqual(idsOf(relatives.parents), ["1 up"])
        assert.deepEqual(idsOf(relatives.children), ["1 down"])
        for (let generation = 1; generation <= 4; generation += 1) {
          assert.deepEqual(
            idsOf(parentsOf.get(`${generation} up`)),
            generation < ancestors ? [`${generation + 1} up`] : []
          )
          assert.deepEqual(
            idsOf(childrenOf.get(`${generation} down`)),
            generation < descendants ? [`${generation + 1} down`] : []
          )
        }
      })
    }
  })

  it("knows who has parents, and children past its range", async () => {
    await write([
      person("great-grandfather"),
      person("grandfather", "great-grandfather"),
      person("grandmother"),
      person("father", "grandfather", "grandmother"),
      person("anchor", "father"),
      person("elder", "anchor"),
      person("younger", "anchor"),
      person("grandson", "elder"),
    ])

    const { withChildren, withParents } = await find("anchor")
    assert.deepEqual(withChildren, new Set(["elder"]))
    assert.deepEqual(
      withParents,
      new Set(["grandfather", "father", "anchor", "elder", "younger"])
    )
    const further = await find("anchor", 3, 2)
    assert.deepEqual(further.withChildren, new Set())
    assert.ok(further.withParents.has("grandson"))
    assert.ok(!further.withParents.has("great-grandfather"))
  })

  it("follows whoever stands in two generations from both", async () => {
    await write([
      person("oldest"),
      person("elder", "oldest"),
      person("grandfather", "elder"),
      person("mother", "elder"),
      person("father", "grandfather"),
      person("anchor", "father", "mother"),
    ])
    const { parentsOf } = await find("anchor", 4)

    assert.deepEqual(idsOf(parentsOf.get("elder")), ["oldest"])
    assert.deepEqual(idsOf(parentsOf.get("oldest")), [])
    assert.ok(parentsOf.has("oldest"))
  })

  it("knows both parents of each child", async () => {
    await write([
      person("anchor"),
      person("first"),
      person("second"),
      person("elder", "anchor", "first"),
      person("younger", "anchor", "second"),
    ])
    const { parentsOf } = await find("anchor")

    assert.deepEqual(idsOf(parentsOf.get("elder")), ["anchor", "first"])
    assert.deepEqual(idsOf(parentsOf.get("younger")), ["anchor", "second"])
  })

  it("survives somebody who is their own ancestor", async () => {
    await write([
      person("anchor", "father"),
      person("father", "grandfather"),
      person("grandfather", "anchor"),
    ])
    const { childrenOf, parentsOf, relatives } = await find("anchor", 4, 3)

    assert.deepEqual(idsOf(relatives.parents), ["father"])
    assert.deepEqual(idsOf(relatives.children), ["grandfather"])
    assert.deepEqual(idsOf(parentsOf.get("father")), ["grandfather"])
    assert.deepEqual(idsOf(parentsOf.get("grandfather")), ["anchor"])
    assert.deepEqual(idsOf(parentsOf.get("anchor")), ["father"])
    assert.deepEqual([...childrenOf.keys()], ["grandfather", "father"])
  })

  it("describes an anchor who has no first name", async () => {
    const nameless = { ...person("nameless"), firstName: undefined }
    await write([
      nameless,
      person("father", "nameless"),
      person("anchor", "father"),
    ])

    assert.match((await find("nameless")).role!, /osoby father Zkušební/)
    assert.equal((await find("anchor")).role, null)
  })

  it("is missing when nobody has the id", async () => {
    assert.equal(await find("any"), null)
  })
})