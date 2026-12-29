import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { type EventCorrection } from "../../data/event-correction.server.ts"
import { findEvent } from "../../data/event-record.server.ts"
import { events, personEvents, persons } from "../../data/tables.ts"
import { EMPTY_ARCHIVE, type FakeEvent } from "../../fake/fake-archive.ts"
import { writeArchive } from "../../fake/write-archive.server.ts"
import { readDateSpan } from "../../utils/public/date-text.ts"
import { changeEvent } from "./change-event.ts"
import { DEFAULT_VIEW } from "./persons-view.ts"

const NAMES = {
  anna: "Anna",
  dana: "Dana",
  ema: "Ema",
  eva: "Eva",
  karel: "Karel",
}
const EVENT = "event"

describe("changing an event", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Writes the event that is going to be corrected and the others. */
  const write = (event: FakeEvent, ...others: FakeEvent[]) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      events: [{ ...event, key: EVENT }, ...others],
      persons: Object.entries(NAMES).map(([key, firstName]) => ({
        key,
        firstName,
        lastName: "Zkušební",
        isAlive: ![event, ...others].some(
          ({ persons: owners, type }) =>
            type === "death" && owners.includes(key)
        ),
        parents: [],
      })),
    })

  async function change(
    {
      date,
      ...more
    }: Partial<Omit<EventCorrection, "date">> & {
      date?: string
    },
    { personId = "anna", placedIds = [] as string[] } = {}
  ) {
    const recorded = (await findEvent(connection.database, EVENT))!
    return changeEvent(
      connection.database,
      EVENT,
      {
        correction: {
          ...recorded,
          type: recorded.type.name,
          ...(date !== undefined && { date: readDateSpan(date)! }),
          ...more,
        },
        placedIds,
      },
      { kind: "person", personId, view: DEFAULT_VIEW }
    )
  }

  const readErrors = async (...args: Parameters<typeof change>) => {
    const outcome = await change(...args)
    return outcome.kind === "invalid" ? outcome.errors : outcome.kind
  }

  const readNotes = async (...args: Parameters<typeof change>) => {
    const outcome = await change(...args)
    assert.equal(outcome.kind, "saved")
    return outcome.kind === "saved"
      ? (outcome.message.notes ?? []).map(({ link, text }) =>
          link === undefined ? text : `${text} [${link.label}: ${link.path}]`
        )
      : []
  }

  const BIRTH: FakeEvent = { date: "1901", persons: ["anna"], type: "birth" }

  it("does not count the event itself as another birth", async () => {
    await write(BIRTH)
    assert.equal(await readErrors({ date: "1902" }), "saved")
    assert.equal(
      (await connection.database.find(events, EVENT))!.date,
      "1902-01-01"
    )
  })

  it("gives nobody a second birth, by its type or by whose it is", async () => {
    const meeting = { date: "1930", persons: ["anna"], type: "Setkání" }
    await write(meeting, BIRTH)
    assert.deepEqual(await readErrors({ type: "Narození" }), {
      owners: [
        "Osoba Anna Zkušební už má vlastní narození (1901). Pokud s touhle událostí jen souvisí, vyber ji v poli „S kým jen souvisí“. Datum můžeš opravit ve formuláři „Upravit osobu“.",
      ],
    })
    assert.equal(
      await readErrors({
        ownerIds: [],
        relatedIds: ["anna"],
        type: "Narození",
      }),
      "saved"
    )
  })

  it("says it beside the answer when somebody has just been placed", async () => {
    await write({ ...BIRTH, persons: ["eva"], unrecorded: ["anna"] }, BIRTH)
    assert.deepEqual(
      await readErrors(
        { ownerIds: ["anna", "eva"], unplacedIds: [] },
        { placedIds: ["anna"] }
      ),
      {
        "placement.anna": [
          "Osoba Anna Zkušební už má vlastní narození (1901). Pokud s touhle událostí jen souvisí, zvol „Související událost“.",
        ],
      }
    )
  })

  it("judges whoever another window has placed since by the place they have", async () => {
    await write(
      { date: "1901", persons: ["anna", "eva"], type: "marriage" },
      {
        ...BIRTH,
        persons: ["eva"],
      }
    )
    const unplacedEva = { ownerIds: ["anna"], unplacedIds: ["eva"] }
    assert.deepEqual(await readErrors({ ...unplacedEva, type: "Narození" }), {
      "placement.eva": [
        "Osoba Eva Zkušební už má vlastní narození (1901). Pokud s touhle událostí jen souvisí, zvol „Související událost“.",
      ],
    })

    assert.equal(
      (await change({ ...unplacedEva, date: "1950", type: "Úmrtí" })).kind,
      "saved"
    )
    const eva = await connection.database.find(persons, "eva")
    assert.equal(eva!.is_alive, false)
  })

  it("lets nobody die before they were born, not one of several", async () => {
    await write(
      { date: "1990", persons: ["anna", "eva"], type: "death" },
      { ...BIRTH, persons: ["eva"] }
    )
    const errors = await readErrors({ date: "1900" })
    assert.ok(typeof errors === "object" && errors["date"]!.length === 1)
    assert.match(errors["date"][0]!, /Eva Zkušební/)
  })

  it("saves a note beside dates that have contradicted each other before", async () => {
    await write({ date: "1900", persons: ["anna"], type: "death" }, BIRTH)
    assert.equal(await readErrors({ note: "Podle matriky" }), "saved")
    assert.notEqual(await readErrors({ date: "1899" }), "saved")
    // Another owner has not been judged beside that date yet.
    assert.equal(await readErrors({ ownerIds: ["anna", "eva"] }), "saved")
  })

  it("offers the marriage only when the correction has to do with it", async () => {
    await write({ date: "1930", persons: ["anna", "karel"], type: "marriage" })
    assert.deepEqual(await readNotes({ place: "Kolín" }), [])
    assert.deepEqual(await readNotes({ type: "Setkání" }), [])
    const [offer, ...others] = await readNotes({ type: "Sňatek" })
    assert.match(offer!, /^V archivu spolu zatím nemají zapsané manželství\./)
    assert.deepEqual(others, [])
  })

  it("leads to somebody who has the event still, when it has left the page", async () => {
    await write({
      date: "1930",
      persons: ["anna"],
      related: ["karel"],
      type: "Setkání",
    })
    assert.deepEqual(await readNotes({ ownerIds: [] }), [
      "Událost v archivu zůstala. Na téhle ose není, protože k ní osoba Anna Zkušební už není připojená. [Stránka osoby Karel Zkušební: /persons/karel]",
    ])
    // It was not on that timeline to begin with.
    assert.deepEqual(await readNotes({ place: "Kolín" }), [])
  })

  it("says who has lost their death, three lines at most", async () => {
    const owners = Object.keys(NAMES)
    await write({ date: "1930", persons: owners, type: "death" })
    assert.deepEqual(
      await readNotes({ ownerIds: owners.filter((id) => id !== "eva") }),
      [
        "Osoba Eva Zkušební už nemá zapsané vlastní úmrtí. Pokud žije, zapni „Žijící“. [Upravit osobu: /persons/edit-person/eva]",
      ]
    )
    const notes = await readNotes({ type: "Setkání" })
    assert.equal(notes.length, 3)
    assert.equal(
      notes[2],
      "Totéž platí pro další 2 osoby: Ema Zkušební, Karel Zkušební."
    )
    const { is_alive } = (await connection.database.find(persons, "eva"))!
    assert.equal(is_alive, false)
  })

  it("does not find an event deleted meanwhile", async () => {
    await write(BIRTH)
    const outcome = changeEvent(
      connection.database,
      "nic",
      {
        correction: {
          date: readDateSpan("1901")!,
          name: null,
          note: null,
          ownerIds: ["anna"],
          place: null,
          relatedIds: [],
          type: "Narození",
          unplacedIds: [],
        },
        placedIds: [],
      },
      { kind: "person", personId: "anna", view: DEFAULT_VIEW }
    )
    assert.deepEqual(await outcome, { kind: "missing" })
  })

  it("does not take somebody deleted meanwhile, nor leaves it to nobody", async () => {
    await write({ date: "1930", persons: ["anna"], type: "Setkání" })
    assert.equal(await readErrors({ ownerIds: ["nikdo"] }), "missing-person")
    assert.equal(
      await readErrors({ ownerIds: [], unplacedIds: ["nikdo"] }),
      "missing-person"
    )
    assert.equal(await connection.database.query(personEvents).count(), 1)
  })
})