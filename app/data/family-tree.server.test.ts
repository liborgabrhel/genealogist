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

  const find = async (id: string) =>
    (await findFamilyTree(connection.database, id))!

  it("has two generations up and one down", async () => {
    await write([
      person("great"),
      person("grandmother", "great"),
      person("father", "grandmother"),
      person("anchor", "father"),
      person("child", "anchor"),
      person("grandchild", "child"),
    ])
    const { anchor, parentsOf, relatives } = await find("anchor")

    assert.equal(anchor.first_name, "anchor")
    assert.deepEqual(idsOf(relatives.parents), ["father"])
    assert.deepEqual(idsOf(parentsOf.get("father")), ["grandmother"])
    assert.deepEqual(idsOf(relatives.children), ["child"])
    assert.deepEqual([...parentsOf.keys()].toSorted(), ["child", "father"])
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
    const { parentsOf, relatives } = await find("anchor")

    assert.deepEqual(idsOf(relatives.parents), ["father"])
    assert.deepEqual(idsOf(relatives.children), ["grandfather"])
    assert.deepEqual(idsOf(parentsOf.get("father")), ["grandfather"])
  })

  it("describes whoever has no first name, in any generation", async () => {
    const nameless = { ...person("nameless"), firstName: undefined }
    await write([
      nameless,
      person("father", "nameless"),
      person("anchor", "father"),
    ])
    const { roles } = await find("anchor")

    assert.deepEqual([...roles.keys()], ["nameless"])
    assert.match(roles.get("nameless")!, /osoby father Zkušební/)
  })

  it("is missing when nobody has the id", async () => {
    assert.equal(await findFamilyTree(connection.database, "any"), null)
  })
})