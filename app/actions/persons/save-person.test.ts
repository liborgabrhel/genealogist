import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { fromSpanColumns } from "../../data/date-columns.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { findLives } from "../../data/person-lives.server.ts"
import { findPerson } from "../../data/person-record.server.ts"
import { events, personEvents, persons } from "../../data/tables.ts"
import {
  EMPTY_ARCHIVE,
  type FakeEvent,
  type FakePerson,
} from "../../fake/fake-archive.ts"
import { writeArchive } from "../../fake/write-archive.server.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import {
  DEATH_TO_REMOVE,
  parsePersonForm,
  toPersonValues,
} from "./person-form.ts"
import { savePerson } from "./save-person.ts"

const PERSONS: FakePerson[] = ["anna", "karel", "eva"].map((key) => ({
  key,
  firstName: key,
  lastName: "Zkušební",
  isAlive: false,
  parents: [],
}))

describe("saving the birth and the death of a person", () => {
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
      persons: PERSONS,
    })

  /** Opens the form of a person as the app draws it. */
  async function open(id: string) {
    const { database } = connection
    const person = (await findPerson(database, id))!
    const life = (await findLives(database, [id])).get(id)!
    const { birth, death, ...values } = toPersonValues(
      person,
      life.state.kind === "living"
    )
    const form = new FormData()
    for (const [name, value] of Object.entries(values)) {
      if (typeof value === "string") form.set(name, value)
    }
    if (values.isAlive) form.set("isAlive", "on")
    if (person.death) form.set(DEATH_TO_REMOVE, person.death.id)
    for (const [key, texts] of Object.entries({ birth, death })) {
      for (const [name, value] of Object.entries(texts)) {
        form.set(`${key}.${name}`, value)
      }
    }
    return form
  }

  async function send(id: string | undefined, form: FormData) {
    const { errors, person } = parsePersonForm(form)
    if (person === undefined) return { errors, kind: "invalid" }
    return savePerson(connection.database, person, id)
  }

  async function edit(id: string, changes: Record<string, string>) {
    const form = await open(id)
    for (const [name, value] of Object.entries(changes)) form.set(name, value)
    return send(id, form)
  }

  /** Every event in the archive: when and where, and whose it is. */
  async function readEvents() {
    const { database } = connection
    const rows = await database.query(events).orderBy("date").all()
    const links = await database.query(personEvents).orderBy("person_id").all()
    return rows.map((row) => {
      const linked = links.filter(({ event_id }) => event_id === row.id)
      return [
        writeDateSpan(fromSpanColumns(row)),
        row.place,
        linked.map(({ person_id, role }) => `${person_id}:${role}`).join(" "),
      ]
    })
  }

  const birth = (persons: string[], more: Partial<FakeEvent> = {}) => ({
    date: "14. 3. 1934",
    persons,
    place: "Kolín",
    type: "birth",
    ...more,
  })
  const death = (persons: string[], more: Partial<FakeEvent> = {}) => ({
    date: "2. 11. 2019",
    persons,
    place: "Praha",
    type: "death",
    ...more,
  })

  it("makes an event of the person's own when there was none", async () => {
    await write()

    await edit("anna", { "birth.date": "9. 1940", "death.place": "Praha" })

    assert.deepEqual((await readEvents()).sort(), [
      ["9. 1940", null, "anna:own"],
      ["datum neznámé", "Praha", "anna:own"],
    ])
  })

  it("corrects an event for everybody whose it is", async () => {
    await write(birth(["anna", "karel"]))

    await edit("anna", { "birth.date": "1935" })

    assert.deepEqual(await readEvents(), [
      ["1935", "Kolín", "anna:own karel:own"],
    ])
  })

  it("writes only what was changed since the form was opened", async () => {
    await write(birth(["anna"]))
    const form = await open("anna")

    await edit("anna", { "birth.date": "1935" })
    form.set("birth.place", "Čáslav")
    await send("anna", form)

    assert.deepEqual(await readEvents(), [["1935", "Čáslav", "anna:own"]])
  })

  it("tells a date nobody knows from an emptied field", async () => {
    await write(birth(["anna", "karel"], { place: undefined }), death(["eva"]))

    await edit("anna", { "birth.date": "neznámé" })
    await edit("eva", { "death.date": "neznámé" })
    await edit("eva", { "death.place": "" })
    assert.deepEqual((await readEvents()).sort(), [
      ["datum neznámé", null, "anna:own karel:own"],
      ["datum neznámé", null, "eva:own"],
    ])
  })

  it("leaves a span from before alone and refuses a new one", async () => {
    await write(birth(["anna"], { date: "1838–1842" }))

    assert.equal((await edit("anna", { note: "Zkouška" })).kind, "saved")
    assert.deepEqual(await readEvents(), [["1838–1842", "Kolín", "anna:own"]])

    const { errors } = await edit("anna", { "birth.date": "1838–1843" })
    assert.deepEqual(errors, {
      "birth.date": [
        "Rozmezí se tu nedá uložit. Napiš jedno datum, nebo pole nech prázdné.",
      ],
    })
  })

  describe("once both of its fields are emptied", () => {
    const EMPTIED = { "birth.date": "", "birth.place": "" }

    it("deletes an event with nothing else in it", async () => {
      await write(birth(["anna"]))
      await edit("anna", EMPTIED)

      assert.deepEqual(await readEvents(), [])
    })

    it("only takes one from the person when it is somebody else's too", async () => {
      await write(birth(["anna", "karel"]))
      await edit("anna", EMPTIED)

      assert.deepEqual(await readEvents(), [
        ["14. 3. 1934", "Kolín", "karel:own"],
      ])
    })

    for (const [what, more] of [
      ["a name", { name: "Narození dvojčat" }],
      ["a note", { note: "Podle matriky" }],
      ["somebody related", { related: ["eva"] }],
    ] as const) {
      it(`keeps one with ${what} at an unknown date`, async () => {
        await write(birth(["anna"], more as Partial<FakeEvent>))
        await edit("anna", EMPTIED)

        const [event] = await readEvents()
        assert.deepEqual(event?.slice(0, 2), ["datum neznámé", null])
        assert.match(event?.[2] ?? "", /^anna:own/)
      })
    }
  })

  describe("once the person is marked as living", () => {
    it("deletes the death with all that is in it", async () => {
      await write(death(["anna"], { note: "Zkouška", related: ["eva"] }))
      await edit("anna", { isAlive: "on" })

      assert.deepEqual(await readEvents(), [])
      const anna = await connection.database.find(persons, "anna")
      assert.equal(anna?.is_alive, true)
    })

    it("leaves it to those whose it is too, or may be", async () => {
      await write(
        death(["anna", "karel"]),
        death(["eva"], { date: "2020", unrecorded: ["karel"] })
      )
      await edit("anna", { isAlive: "on" })
      await edit("eva", { isAlive: "on" })

      assert.deepEqual(await readEvents(), [
        ["2. 11. 2019", "Praha", "karel:own"],
        ["2020", "Praha", "karel:null"],
      ])
    })

    it("keeps a death written since the form was opened", async () => {
      await write(birth(["anna"]))
      await edit("anna", { isAlive: "on" })
      const form = await open("anna")
      const other = await open("anna")
      other.delete("isAlive")
      other.set("death.date", "2019")
      await send("anna", other)

      form.set("note", "Zkouška")
      assert.equal((await send("anna", form)).kind, "saved")
      assert.equal((await readEvents())[1]?.[0], "2019")
      const anna = await connection.database.find(persons, "anna")
      assert.equal(anna?.is_alive, false)
      assert.equal(anna?.note, "Zkouška")

      // The switch hides the field of the death, so the error is at the other one.
      form.set("birth.date", "2020")
      const { errors } = await send("anna", form)
      assert.deepEqual(Object.keys(errors), ["birth.date"])
    })

    it("does not read the hidden fields of the death", async () => {
      await write()
      const outcome = await edit("anna", {
        isAlive: "on",
        "death.date": "po válce",
      })

      assert.equal(outcome.kind, "saved")
      assert.deepEqual(await readEvents(), [])
    })
  })

  describe("with a death before the birth", () => {
    it("says so at the death, whichever date was changed", async () => {
      await write(birth(["anna"]), death(["anna"]))
      const expected = (date: string) => ({
        "death.date": [
          `Úmrtí vychází dřív než narození ${date.replaceAll(" ", "\u00A0")}. Zkontroluj obě data.`,
        ],
      })

      const { errors } = await edit("anna", { "death.date": "1933" })
      assert.deepEqual(errors, expected("14. 3. 1934"))
      const changedBirth = await edit("anna", { "birth.date": "2020" })
      assert.deepEqual(changedBirth.errors, expected("2020"))
      assert.equal((await readEvents())[0]?.[0], "14. 3. 1934")
    })

    it("saves what is not certain", async () => {
      await write(birth(["anna"]))

      for (const date of ["1934", "okolo 1930", "1930?", "neznámé"]) {
        const { kind } = await edit("anna", { "death.date": date })
        assert.equal(kind, "saved", date)
      }
    })

    it("takes two shared events that are corrected at once", async () => {
      await write(
        birth(["anna", "karel"], { date: "1834" }),
        death(["anna", "karel"], { date: "1840" })
      )

      const dates = { "birth.date": "1934", "death.date": "1940" }
      assert.equal((await edit("anna", dates)).kind, "saved")
      const back = { "birth.date": "1834", "death.date": "1840" }
      assert.equal((await edit("karel", back)).kind, "saved")
    })

    it("counts the others whose event is changed", async () => {
      await write(
        birth(["anna", "karel"]),
        death(["karel", "eva"], { date: "1940" }),
        birth(["eva"], { date: "1930" })
      )

      const { errors } = await edit("anna", { "birth.date": "1950" })
      assert.deepEqual(errors, {
        "birth.date": [
          "U osoby karel Zkušební by úmrtí 1940 vycházelo dřív než narození. Zkontroluj datum narození.",
        ],
      })

      const changedDeath = await edit("eva", { "death.date": "1932" })
      assert.deepEqual(changedDeath.errors, {
        "death.date": [
          "U osoby karel Zkušební by úmrtí vycházelo dřív než narození 14.\u00A03.\u00A01934. Zkontroluj datum úmrtí.",
        ],
      })
    })
  })

  describe("of somebody new", () => {
    const add = (fields: Record<string, string>) => {
      const form = new FormData()
      form.set("lastName", "Nová")
      for (const [name, value] of Object.entries(fields)) form.set(name, value)
      return send(undefined, form)
    }
    const newEvent = (type: string, date: string) => ({
      "eventsToCreate[0].name": "",
      "eventsToCreate[0].type": type,
      "eventsToCreate[0].date": date,
    })
    const readIsAlive = async () =>
      (await connection.database.findOne(persons, {
        where: { last_name: "Nová" },
      }))!.is_alive

    it("writes both, and the death turns the switch off", async () => {
      await write()

      await add({ "birth.date": "1934", "death.date": "2019" })
      assert.deepEqual(
        (await readEvents()).map(([date]) => date),
        ["1934", "2019"]
      )
      assert.equal(await readIsAlive(), false)
    })

    it("lets a death among the other events turn it off", async () => {
      await write()

      await add({ isAlive: "on", ...newEvent("Úmrtí", "2019") })
      assert.equal(await readIsAlive(), false)
    })

    it("compares the dates with the other events", async () => {
      await write(birth(["anna"], { date: "1950" }))
      const [event] = await connection.database.query(events).all()

      const created = await add({
        "birth.date": "1934",
        ...newEvent("úmrtí", "1930"),
      })
      assert.deepEqual(Object.keys(created.errors), ["eventsToCreate[0].date"])
      const connected = await add({
        "death.date": "1940",
        ownEventsToConnect: event!.id,
      })
      assert.deepEqual(Object.keys(connected.errors), ["death.date"])
    })
  })

  it("keeps the last name at birth only when it differs", async () => {
    await write()
    const read = async () =>
      (await connection.database.find(persons, "anna"))?.birth_last_name

    await edit("anna", { birthLastName: "Malá" })
    assert.equal(await read(), "Malá")
    await edit("anna", { birthLastName: " Zkušební " })
    assert.equal(await read(), null)
  })

  it("says that the person is gone", async () => {
    await write()
    const form = await open("anna")
    await connection.database.delete(persons, "anna")

    assert.equal((await send("anna", form)).kind, "missing")
  })
})