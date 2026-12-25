import * as assert from "remix/assert"
import { rawSql } from "remix/data-table"
import { loadMigrations } from "remix/data-table/migrations/node"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { openDatabase, type OpenDatabase } from "./database.server.ts"

const MIGRATION = "20261225093424"
const BEFORE = "20261225081906"

type OldPerson = { gender: string | null; note?: string }

describe("the migration that makes the sex of a person a choice", () => {
  let connection: OpenDatabase
  let migrations: Awaited<ReturnType<typeof loadMigrations>>

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    migrations = await loadMigrations("db/migrations")
    await connection.database.migrate(migrations, { to: BEFORE })
  })

  afterEach(() => connection.close())

  const migrate = () =>
    connection.database.migrate(migrations, { to: MIGRATION })

  async function writePersons(persons: OldPerson[]) {
    const now = "2026-12-24T12:00:00.000Z"
    for (const [index, { gender, note }] of persons.entries()) {
      const id = `p${String(index).padStart(3, "0")}`
      await connection.database.exec(
        rawSql(
          `INSERT INTO persons (id, last_name, gender, note, created_at, updated_at)
           VALUES (?, 'Zkušební', ?, ?, ?, ?)`,
          [id, gender, note ?? null, now, now]
        )
      )
    }
  }

  async function readPersons() {
    const { rows = [] } = await connection.database.exec(
      rawSql("SELECT gender, note FROM persons ORDER BY id")
    )
    return rows.map((row) => Object.values(row))
  }

  it("recognises a man, a woman and what says neither, however written", async () => {
    const texts = {
      male: [
        "muž",
        "Muž",
        "MUŽ",
        "muz",
        " muž\t",
        "muž".normalize("NFD"),
      ].concat(["male", "Man", "M", "m.", "mužské", "Mužský", "♂"]),
      female: ["žena", "ŽENA", "zena", "žena\u00a0", "Žena".normalize("NFD")]
        .concat(["Female", "woman", "f", "Ž", "ž.", "Z", "ženské", "ŽENSKÝ"])
        .concat(["♀"]),
      none: ["", "  ", "?", "-", "—", "neuvedeno", "Neznámé", "NEZNÁMÝ"].concat(
        ["nezjištěno", "neznama", "unknown"]
      ),
    }
    const cases = Object.entries(texts).flatMap(([gender, written]) =>
      written.map((text) => ({
        expected: gender === "none" ? null : gender,
        text,
      }))
    )
    await writePersons(cases.map(({ text }) => ({ gender: text })))
    await migrate()

    const persons = await readPersons()
    for (const [index, { expected, text }] of cases.entries()) {
      assert.deepEqual(persons[index], [expected, null], JSON.stringify(text))
    }
  })

  it("moves a text it cannot read to the end of the note", async () => {
    await writePersons([
      { gender: "nejspíš žena " },
      { gender: "muž?", note: "Podle matriky." },
      { gender: "chlapec", note: "" },
      { gender: null, note: "Beze změny." },
      { gender: "žena", note: "Beze změny." },
    ])
    await migrate()

    assert.deepEqual(await readPersons(), [
      [null, "Pohlaví: nejspíš žena"],
      [null, "Podle matriky.\nPohlaví: muž?"],
      [null, "Pohlaví: chlapec"],
      [null, "Beze změny."],
      ["female", "Beze změny."],
    ])
  })

  it("allows nothing but the two from then on", async () => {
    await writePersons([{ gender: "muž" }])
    await migrate()

    const write = (gender: string) =>
      connection.database.exec(
        rawSql("UPDATE persons SET gender = ?", [gender])
      )
    await write("female")
    for (const gender of ["muž", "Male", ""]) {
      await assert.rejects(async () => write(gender), undefined, gender)
    }
  })

  it("goes down to texts it recognises on the way up again", async () => {
    await writePersons([
      { gender: "M" },
      { gender: "woman" },
      { gender: null },
      { gender: "chlapec" },
    ])
    await migrate()
    const persons = await readPersons()

    await connection.database.migrate(migrations, {
      direction: "down",
      to: MIGRATION,
    })
    assert.deepEqual(await readPersons(), [
      ["muž", null],
      ["žena", null],
      [null, null],
      [null, "Pohlaví: chlapec"],
    ])

    await migrate()
    assert.deepEqual(await readPersons(), persons)
  })
})