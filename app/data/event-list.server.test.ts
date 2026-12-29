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
import { NO_FILTER } from "./event-filter.ts"
import {
  EVENTS_ON_PAGE,
  findEventList,
  type EventListView,
  findEventPlace,
} from "./event-list.server.ts"

const ALL: EventListView = {
  ...NO_FILTER,
  layout: "timeline",
  sort: "date",
  isDescending: false,
  page: 1,
}

function person(key: string, firstName?: string): FakePerson {
  return { key, firstName, isAlive: false, lastName: "Zkušební", parents: [] }
}

describe("the events of the archive", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  const write = (events: FakeEvent[], persons: FakePerson[] = []) =>
    writeArchive(connection.database, { ...EMPTY_ARCHIVE, events, persons })
  const find = (page = 1, change: Partial<EventListView> = {}) =>
    findEventList(connection.database, { ...ALL, ...change, page })
  const event = (date: string, type = "Setkání"): FakeEvent => ({
    date,
    persons: [],
    type,
  })

  it("come in the order they happened, what has no year at the end", async () => {
    await write(
      [
        "neznámé",
        "1938?",
        "okolo 1938",
        "1938",
        "?–1950",
        "9. 1938",
        "2. 9. 1938",
        "1937–1960",
      ].map((date) => event(date))
    )

    const { rows, years } = await find()
    assert.deepEqual(
      rows.map(({ date }) => writeDateSpan(date)),
      [
        "1937–1960",
        "9. 1938",
        "2. 9. 1938",
        "1938",
        "okolo 1938",
        "1938?",
        "?–1950",
        "datum neznámé",
      ]
    )
    assert.equal(writeDateSpan(years!), "1937–1960")
  })

  it("have a birth before and a death after what happened the same day", async () => {
    await write([
      event("3. 2. 1875", "death"),
      event("3. 2. 1875", "Křest"),
      event("3. 2. 1875", "birth"),
    ])

    const { rows } = await find()
    assert.deepEqual(
      rows.map(({ type }) => type.key ?? type.name),
      ["birth", "Křest", "death"]
    )
  })

  it("name everybody by what they are to the event, as its title does", async () => {
    await write(
      [
        {
          ...event("1923"),
          persons: ["josef", "anna", "mother"],
          related: ["karel"],
          unrecorded: ["eva"],
        },
      ],
      [
        { ...person("mother"), gender: "female" },
        person("josef", "Josef"),
        person("karel", "Karel"),
        person("eva", "Eva"),
        { ...person("anna", "Anna"), parents: ["mother"] },
      ]
    )

    const [found] = (await find()).rows
    assert.deepEqual(
      found!.owners.map(({ first_name, role }) => first_name ?? role),
      ["matka osoby Anna Zkušební", "Anna", "Josef"]
    )
    assert.deepEqual(
      [...found!.related, ...found!.unplaced].map(({ id }) => id),
      ["karel", "eva"]
    )
  })

  it("are read by pages, each event on one of them", async () => {
    const count = EVENTS_ON_PAGE + 7
    await write(Array.from({ length: count }, () => event("1923")))

    const first = await find()
    const second = await find(2)
    assert.equal(first.eventCount, count)
    assert.equal(first.pageCount, 2)
    assert.equal(first.rows.length, EVENTS_ON_PAGE)
    assert.equal(
      new Set([...first.rows, ...second.rows].map(({ id }) => id)).size,
      count
    )
    assert.deepEqual(await find(9), second)

    assert.deepEqual([first.previousId, second.nextId], [null, null])
    assert.equal(first.nextId, second.rows[0]!.id)
    assert.equal(second.previousId, first.rows.at(-1)!.id)
    const findPlace = (id: string) =>
      findEventPlace(connection.database, id, ALL)
    assert.deepEqual(await findPlace(second.previousId!), {
      kind: "shown",
      page: 1,
      pageCount: 2,
    })
    assert.deepEqual(await findPlace(first.nextId!), {
      kind: "shown",
      page: 2,
      pageCount: 2,
    })
    assert.deepEqual(await findPlace("nic"), { kind: "gone" })
  })

  it("are narrowed down and sorted before they are cut to pages", async () => {
    const at = (place: string, date: string) => ({ ...event(date), place })
    await write([
      at("Kolín", "1900"),
      at("Zdice", "1950"),
      at("Zdice", "1940"),
      at("Žatec", "1890"),
      event("1960"),
    ])
    const { eventCount, foundCount, rows } = await find(1, {
      fromYear: 1900,
      isDescending: true,
      layout: "list",
      sort: "place",
    })
    assert.deepEqual(
      rows.map(({ date }) => writeDateSpan(date)),
      ["1940", "1950", "1900", "1960"]
    )
    assert.deepEqual([eventCount, foundCount], [5, 4])
  })

  it("have no years when nobody knows any, and none at all in an empty archive", async () => {
    const empty = await find()
    assert.equal(empty.eventCount, 0)
    assert.equal(empty.personCount, 0)
    assert.equal(empty.pageCount, 1)

    await write([event("neznámé")], [person("jana", "Jana")])
    const { personCount, years } = await find()
    assert.equal(personCount, 1)
    assert.equal(years, null)
  })
})