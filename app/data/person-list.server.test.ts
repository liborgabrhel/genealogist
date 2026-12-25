import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeEvent,
  type FakePerson,
} from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import {
  findPersonList,
  PERSONS_ON_PAGE,
  type PersonListView,
} from "./person-list.server.ts"

/** Somebody as `Anna Nováková` or `Anna Nováková, Malá`, with the birth name after the comma. */
function person(name: string, isAlive = false): FakePerson {
  const [today, birthLastName] = name.split(", ")
  const [lastName, firstName] = today!.split(" ").toReversed()
  return {
    key: name,
    birthLastName,
    firstName,
    lastName: lastName!,
    isAlive,
    parents: [],
  }
}

function birth(name: string, date: string): FakeEvent {
  return { date, persons: [name], type: "birth" }
}

describe("the list of persons", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  const write = (names: string[], events: FakeEvent[] = []) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      events,
      persons: names.map((name) => person(name)),
    })

  const find = (view: Partial<PersonListView> = {}) =>
    findPersonList(connection.database, {
      search: "",
      sort: "name",
      isDescending: false,
      page: 1,
      ...view,
    })

  /** The ids of the persons found, which are their names here. */
  const list = async (view: Partial<PersonListView>) =>
    (await find(view)).rows.map(({ id }) => id)

  it("finds the words in any of the names, blind to accents and case", async () => {
    await write(["Anna Nováková, Malá", "Jan Čapek", "Malý"])

    assert.deepEqual(await list({ search: "capek" }), ["Jan Čapek"])
    assert.deepEqual(await list({ search: "MALÁ  anna" }), [
      "Anna Nováková, Malá",
    ])
    assert.deepEqual(await list({ search: "mal" }), [
      "Malý",
      "Anna Nováková, Malá",
    ])
    assert.deepEqual(await list({ search: "jan malá" }), [])
  })

  it("sorts the names as Czech does, in both directions", async () => {
    const sorted = [
      "Jan Cibulka",
      "Jan Čapek",
      "Jan Hájek",
      "Hana Chalupa",
      "Jan Chalupa",
      "Jan Zeman",
      "Jan Žák",
    ]
    await write(sorted.toReversed())

    assert.deepEqual(await list({}), sorted)
    assert.deepEqual(await list({ isDescending: true }), sorted.toReversed())
  })

  it("sorts by the birth, with an unknown year last in both directions", async () => {
    await write(
      ["Bez Data", "Okolo Roku", "Bez Roku", "Druhá Letos", "První Letos"],
      [
        birth("Okolo Roku", "okolo 1868"),
        birth("Bez Roku", "neznámé"),
        birth("Druhá Letos", "3. 5. 1901"),
        birth("První Letos", "3. 5. 1901"),
      ]
    )

    const sameDay = ["Druhá Letos", "První Letos"]
    const undated = ["Bez Data", "Bez Roku"]
    assert.deepEqual(await list({ sort: "birth" }), [
      "Okolo Roku",
      ...sameDay,
      ...undated,
    ])
    assert.deepEqual(await list({ isDescending: true, sort: "birth" }), [
      ...sameDay,
      "Okolo Roku",
      ...undated,
    ])
  })

  it("comes in pages, and past the end is the last one", async () => {
    const names = Array.from({ length: PERSONS_ON_PAGE + 1 }, (_, index) => {
      const letters = String.fromCharCode(97 + (index % 26))
      return `Jan ${index < 26 ? "A" : "B"}${letters}`
    })
    await write(names)

    const first = await find()
    assert.equal(first.rows.length, PERSONS_ON_PAGE)
    assert.equal(first.pageCount, 2)
    const last = await find({ page: 9 })
    assert.equal(last.view.page, 2)
    assert.deepEqual(
      last.rows.map(({ id }) => id),
      ["Jan By"]
    )
  })

  it("counts the found, everybody and the living", async () => {
    await writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: [person("Jan Malý", true), person("Eva Malá")],
    })

    const { foundCount, livingCount, personCount } = await find({
      search: "eva",
    })
    assert.deepEqual([foundCount, personCount, livingCount], [1, 2, 1])
  })

  it("is one empty page when nobody is found", async () => {
    const { foundCount, pageCount, rows, view } = await find({ page: 3 })
    assert.deepEqual([foundCount, view.page, pageCount, rows], [0, 1, 1, []])
  })
})