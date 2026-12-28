import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { type NewEvent } from "../../data/new-event.server.ts"
import { events, personEvents, persons } from "../../data/tables.ts"
import { EMPTY_ARCHIVE, type FakeEvent } from "../../fake/fake-archive.ts"
import { writeArchive } from "../../fake/write-archive.server.ts"
import { readDateSpan } from "../../utils/public/date-text.ts"
import { DEFAULT_VIEW } from "./persons-view.ts"
import { saveEvent } from "./save-event.ts"

const NAMES = { anna: "Anna", karel: "Karel", eva: "Eva" }

describe("saving an event", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  const write = (...list: FakeEvent[]) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      events: list,
      persons: Object.entries(NAMES).map(([key, firstName]) => ({
        key,
        firstName,
        lastName: "Zkušební",
        isAlive: true,
        parents: [],
      })),
    })

  const save = (
    type: string,
    date: string,
    ownerIds: string[],
    more: Partial<NewEvent> = {}
  ) =>
    saveEvent(
      connection.database,
      {
        date: readDateSpan(date)!,
        name: null,
        note: null,
        ownerIds,
        place: null,
        relatedIds: [],
        type,
        ...more,
      },
      { personId: "anna", view: DEFAULT_VIEW }
    )

  const readErrors = async (...event: Parameters<typeof save>) => {
    const outcome = await save(...event)
    return outcome.kind === "invalid" ? outcome.errors : outcome.kind
  }

  const countEvents = () => connection.database.query(events).count()

  it("links it to everybody in the role they were chosen for", async () => {
    await write()

    const outcome = await save("Sňatek", "1957", ["anna", "karel"], {
      relatedIds: ["eva"],
    })
    assert.equal(outcome.kind, "saved")
    const links = await connection.database
      .query(personEvents)
      .orderBy("person_id")
      .all()
    assert.deepEqual(
      links.map(({ person_id, role }) => [person_id, role]),
      [
        ["anna", "own"],
        ["eva", "related"],
        ["karel", "own"],
      ]
    )
  })

  it("marks only those whose death it is as living no more", async () => {
    await write()

    await save("umrti", "2019", ["anna", "karel"], { relatedIds: ["eva"] })
    const people = await connection.database
      .query(persons)
      .orderBy("id")
      .select("id", "is_alive")
      .all()
    assert.deepEqual(
      people.map(({ id, is_alive }) => [id, is_alive]),
      [
        ["anna", false],
        ["eva", true],
        ["karel", false],
      ]
    )
  })

  it("refuses a second birth or death, a sentence for each person", async () => {
    await write(
      { date: "14. 3. 1934", persons: ["anna"], place: "Kolín", type: "birth" },
      { date: "neznámé", persons: ["karel"], type: "birth" },
      { date: "1938?", persons: ["anna"], type: "death" }
    )
    const rest =
      "Pokud s touhle událostí jen souvisí, vyber ji v poli „S kým jen souvisí“. Datum můžeš opravit ve formuláři „Upravit osobu“."

    assert.deepEqual(await readErrors("narození", "1935", ["anna", "karel"]), {
      owners: [
        `Osoba Anna Zkušební už má vlastní narození (14.\u00A03.\u00A01934, Kolín). ${rest}`,
        `Osoba Karel Zkušební už má vlastní narození (datum\u00A0neznámé). ${rest}`,
      ],
    })
    assert.deepEqual(await readErrors("Úmrtí", "1939", ["anna"]), {
      owners: [
        `Osoba Anna Zkušební už má vlastní úmrtí (datum neznámé, odhad pro řazení 1938). ${rest}`,
      ],
    })
    assert.equal(await countEvents(), 3)
    // It may be related to another one, and anything else can happen twice.
    const related = await save("narození", "1960", [], { relatedIds: ["anna"] })
    assert.equal(related.kind, "saved")
    assert.equal((await save("Sňatek", "1957", ["anna"])).kind, "saved")
    assert.equal((await save("Sňatek", "1957", ["anna"])).kind, "saved")
  })

  it("refuses a death that is certain to come before the birth", async () => {
    await write(
      { date: "1935", persons: ["anna"], type: "birth" },
      { date: "2004", persons: ["karel"], type: "death" }
    )

    assert.deepEqual(await readErrors("Úmrtí", "1934", ["anna", "eva"]), {
      date: [
        "U osoby Anna Zkušební by úmrtí vycházelo dřív než narození 1935. Zkontroluj datum úmrtí.",
      ],
    })
    assert.deepEqual(await readErrors("Narození", "2005", ["karel"]), {
      date: [
        "U osoby Karel Zkušební by úmrtí 2004 vycházelo dřív než narození. Zkontroluj datum narození.",
      ],
    })
    assert.equal((await save("Úmrtí", "okolo 1934", ["anna"])).kind, "saved")
  })

  it("refuses somebody in both fields, and somebody who is gone", async () => {
    await write()

    assert.deepEqual(
      await readErrors("Sňatek", "1957", ["anna"], { relatedIds: ["anna"] }),
      {
        related: [
          "Osoba Anna Zkušební je v obou polích. Nech ji jen v jednom.",
        ],
      }
    )
    assert.equal(
      await readErrors("Sňatek", "1957", ["nikdo"]),
      "missing-person"
    )
    assert.equal(await countEvents(), 0)
  })
})