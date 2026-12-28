import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeEvent,
  type FakePerson,
} from "../fake/fake-archive.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { writeDateSpan } from "../utils/public/date-text.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import { findPersonEvents } from "./person-events.server.ts"

function person(
  key: string,
  firstName: string | undefined,
  parents: string[] = []
): FakePerson {
  return {
    key,
    firstName,
    lastName: "Zkušební",
    gender: "female",
    isAlive: false,
    parents,
  }
}

describe("the events of a person", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  const write = (persons: FakePerson[], events: FakeEvent[]) =>
    writeArchive(connection.database, { ...EMPTY_ARCHIVE, events, persons })
  const find = (key: string) => findPersonEvents(connection.database, key)

  it("carry everything that is written about them", async () => {
    await write(
      [person("jana", "Jana")],
      [
        {
          date: "1940–1948",
          description: "Obecná a měšťanka.",
          name: "Škola",
          note: "Podle vysvědčení.",
          persons: ["jana"],
          place: "Kutná Hora",
          type: "Vzdělání",
        },
      ]
    )

    const [event, ...others] = await find("jana")
    assert.equal(others.length, 0)
    assert.equal(writeDateSpan(event!.date), "1940–1948")
    assert.equal(event!.name, "Škola")
    assert.deepEqual(event!.type, { key: null, name: "Vzdělání" })
    assert.equal(event!.place, "Kutná Hora")
    assert.equal(event!.description, "Obecná a měšťanka.")
    assert.equal(event!.note, "Podle vysvědčení.")
  })

  it("say whose they are, and who else has them for their own", async () => {
    await write(
      [person("jana", "Jana"), person("eva", "Eva"), person("petra", "Petra")],
      [
        { date: "1950", persons: ["petra", "eva", "jana"], type: "Sňatek" },
        {
          date: "1960",
          persons: ["eva"],
          related: ["jana", "petra"],
          type: "Narození",
        },
        { date: "1970", persons: [], type: "Sraz", unrecorded: ["jana"] },
        { date: "1980", persons: ["eva"], type: "Úmrtí" },
      ]
    )

    assert.deepEqual(
      (await find("jana")).map(({ owners, role, type }) => [
        type.name,
        role,
        owners.map(({ id }) => id),
      ]),
      [
        ["Sňatek", "own", ["eva", "petra"]],
        ["Narození", "related", ["eva"]],
        ["Sraz", null, []],
      ]
    )
  })

  it("name the others nobody has placed, only to somebody who is not placed either", async () => {
    await write(
      [person("jana", "Jana"), person("eva", "Eva"), person("petra", "Petra")],
      [
        {
          date: "1970",
          persons: ["petra"],
          type: "Sraz",
          unrecorded: ["jana", "eva"],
        },
      ]
    )

    const readOthers = async (key: string) => {
      const [event] = await find(key)
      return {
        owners: event!.owners.map(({ id }) => id),
        linked: event!.linked.map(({ id }) => id),
      }
    }
    assert.deepEqual(await readOthers("jana"), {
      linked: ["eva"],
      owners: ["petra"],
    })
    assert.deepEqual(await readOthers("petra"), { linked: [], owners: [] })
  })

  it("name everybody else linked to a related one that is nobody's own", async () => {
    await write(
      [person("jana", "Jana"), person("eva", "Eva"), person("petra", "Petra")],
      [
        {
          date: "1970",
          persons: [],
          related: ["jana", "petra"],
          type: "Sraz",
          unrecorded: ["eva"],
        },
      ]
    )

    const [event] = await find("jana")
    assert.deepEqual(
      event!.linked.map(({ id }) => id),
      ["eva", "petra"]
    )
    assert.deepEqual((await find("eva"))[0]!.linked, [])
  })

  it("tell an owner without a first name by their role", async () => {
    await write(
      [person("mother", undefined), person("jana", "Jana", ["mother"])],
      [
        {
          date: "1930",
          persons: ["mother"],
          related: ["jana"],
          type: "Úmrtí",
        },
      ]
    )

    const [event] = await find("jana")
    assert.equal(event!.owners[0]!.first_name, null)
    assert.equal(event!.owners[0]!.role, "matka osoby Jana Zkušební")
  })

  it("are in the order they happened, an unknown date last", async () => {
    await write(
      [person("jana", "Jana")],
      [
        { date: "neznámé", persons: ["jana"], type: "Biřmování" },
        { date: "1950", persons: ["jana"], type: "Úmrtí" },
        { date: "1950", persons: ["jana"], type: "Nemoc" },
        { date: "1950", persons: ["jana"], type: "Narození" },
        { date: "okolo 1949", persons: ["jana"], type: "Křest" },
      ]
    )

    assert.deepEqual(
      (await find("jana")).map(({ type }) => type.name),
      ["Křest", "Narození", "Nemoc", "Úmrtí", "Biřmování"]
    )
  })

  it("are none for somebody without any", async () => {
    await write([person("jana", "Jana")], [])
    assert.deepEqual(await find("jana"), [])
  })
})