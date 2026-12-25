import * as assert from "remix/assert"
import { rawSql } from "remix/data-table"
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
import { findLives } from "./person-lives.server.ts"

function person(key: string, isAlive = false): FakePerson {
  return {
    key,
    firstName: "Osoba",
    lastName: "Zkušební",
    gender: "female",
    isAlive,
    parents: [],
  }
}

describe("the life of a person", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  const write = (persons: FakePerson[], events: FakeEvent[]) =>
    writeArchive(connection.database, { ...EMPTY_ARCHIVE, events, persons })

  /** The life in short: when and where they were born, when they died, and the state. */
  async function read(key: string) {
    const life = (await findLives(connection.database, [key])).get(key)!
    return [
      life.birth && writeDateSpan(life.birth.date),
      life.birth?.place ?? null,
      life.death && writeDateSpan(life.death.date),
      life.state.kind === "living" ? "living" : life.state.age,
    ]
  }

  it("is read from the events that are their own", async () => {
    await write(
      [person("mother"), person("son", true)],
      [
        {
          date: "14. 3. 1934",
          persons: ["mother"],
          place: "Kutná Hora",
          type: "birth",
        },
        {
          date: "27. 4. 1959",
          persons: ["son"],
          place: "Kolín",
          related: ["mother"],
          type: "birth",
        },
        {
          date: "2. 11. 2019",
          persons: ["mother"],
          related: ["son"],
          type: "death",
        },
      ]
    )

    assert.deepEqual(await read("mother"), [
      "14. 3. 1934",
      "Kutná Hora",
      "2. 11. 2019",
      "85 let",
    ])
    assert.deepEqual(await read("son"), [
      "27. 4. 1959",
      "Kolín",
      null,
      "living",
    ])
  })

  it("is undated only without a year of the birth or the death", async () => {
    const lives = [
      { birth: "1934", death: "2019", isUndated: false },
      { birth: "1938?", death: "1990", isUndated: false },
      { birth: "neznámé", death: "1990", isUndated: true },
      { birth: "1934", death: "neznámé", isUndated: true },
      // The age cannot be counted, but both years are there.
      { birth: "okolo 1901", death: "1900", isUndated: false },
    ].map((life, index) => ({ ...life, key: `person-${index}` }))
    await write(
      lives.map(({ key }) => person(key)),
      lives.flatMap(({ birth, death, key }) => [
        { date: birth, persons: [key], type: "birth" as const },
        { date: death, persons: [key], type: "death" as const },
      ])
    )

    const found = await findLives(
      connection.database,
      lives.map(({ key }) => key)
    )
    assert.deepEqual(
      lives.map(({ key }) => {
        const { state } = found.get(key)!
        return state.kind === "deceased" && state.isUndated
      }),
      lives.map(({ isUndated }) => isUndated)
    )
  })

  it("leaves out an event nobody said whose it is", async () => {
    await write(
      [person("anna", true)],
      [
        { date: "1934", persons: [], type: "birth", unrecorded: ["anna"] },
        { date: "2019", persons: [], type: "death", unrecorded: ["anna"] },
      ]
    )

    assert.deepEqual(await read("anna"), [null, null, null, "living"])
  })

  it("knows a birth by the key of its type, not by the name", async () => {
    await write(
      [person("anna", true)],
      [
        { date: "1934", persons: ["anna"], type: "birth" },
        { date: "1935", persons: ["anna"], type: "Křest" },
      ]
    )
    await connection.database.exec(
      rawSql("UPDATE event_types SET name = 'Porod' WHERE key = 'birth'")
    )
    await connection.database.exec(
      rawSql("UPDATE event_types SET name = 'Narození' WHERE name = 'Křest'")
    )

    assert.equal((await read("anna"))[0], "1934")
  })

  it("says who is deceased, and their age when it can be counted", async () => {
    const birth = (key: string, date: string): FakeEvent => ({
      date,
      persons: [key],
      type: "birth",
    })
    const death = (key: string, date: string): FakeEvent => ({
      date,
      persons: [key],
      type: "death",
    })
    await write(
      [
        person("unmarked"),
        person("marked", true),
        person("undated"),
        person("around"),
        person("unborn"),
      ],
      [
        birth("unmarked", "1939"),
        birth("marked", "1902"),
        // A recorded death counts for more than the mark of the living.
        death("marked", "1978"),
        birth("undated", "1939"),
        death("undated", "neznámé"),
        birth("around", "okolo 1868"),
        death("around", "1931"),
        death("unborn", "1931"),
      ]
    )

    assert.equal((await read("unmarked"))[3], null)
    assert.equal((await read("marked"))[3], "76 let")
    assert.deepEqual((await read("undated")).slice(2), ["datum neznámé", null])
    assert.equal((await read("around"))[3], "~63 let")
    assert.equal((await read("unborn"))[3], null)
  })

  it("is found for each of the persons asked for, and for nobody else", async () => {
    await write([person("anna"), person("eva", true), person("jan")], [])
    const { database } = connection

    assert.deepEqual(
      [
        ...(await findLives(database, ["eva", "anna", "missing"])).keys(),
      ].sort(),
      ["anna", "eva"]
    )
    assert.equal((await findLives(database, [])).size, 0)
  })
})