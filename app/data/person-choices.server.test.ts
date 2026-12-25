import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type FakeArchive, EMPTY_ARCHIVE } from "../fake/fake-archive.ts"
import { birth, death } from "../fake/fake-life.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import { migrateDatabase, openDatabase } from "./database.server.ts"
import { findPersonChoices } from "./person-choices.server.ts"

async function readChoices(archive: Partial<FakeArchive>) {
  const connection = openDatabase(":memory:")
  try {
    await migrateDatabase(connection.database)
    await writeArchive(connection.database, { ...EMPTY_ARCHIVE, ...archive })
    return await findPersonChoices(connection.database)
  } finally {
    await connection.close()
  }
}

describe("the persons a form offers", () => {
  it("tells two of one name apart by the years, the place and the children", async () => {
    const josef = { firstName: "Josef", lastName: "Novotný", isAlive: false }
    const choices = await readChoices({
      persons: [
        { ...josef, key: "younger", gender: "male", parents: [] },
        { ...josef, key: "older", gender: "male", parents: [] },
        {
          key: "anna",
          firstName: "Anna",
          lastName: "Nováková",
          birthLastName: "Novotná",
          isAlive: true,
          parents: ["older"],
        },
      ],
      events: [
        birth("younger", "1935", "Praha"),
        birth("older", "1902", "Kutná Hora"),
        death("older", "1978"),
      ],
    })

    assert.deepEqual(
      choices.map(({ birthPlace, childCount, id, years }) => [
        id,
        years.text,
        birthPlace,
        childCount,
      ]),
      [
        ["anna", "?–", null, 0],
        ["older", "1902–1978", "Kutná Hora", 1],
        ["younger", "1935–?", "Praha", 0],
      ]
    )
    assert.equal(choices[0]!.birthLastName, "Novotná")
    assert.equal(choices[0]!.isLiving, true)
  })

  it("tells somebody without a first name by their role", async () => {
    const choices = await readChoices({
      persons: [
        {
          key: "father",
          lastName: "Malý",
          gender: "male",
          isAlive: false,
          parents: [],
        },
        {
          key: "son",
          firstName: "Alois",
          lastName: "Malý",
          isAlive: false,
          parents: ["father"],
        },
        { key: "nobody", lastName: "Beneš", isAlive: false, parents: [] },
      ],
    })

    assert.deepEqual(
      choices.map(({ id, role }) => [id, role]),
      [
        ["nobody", null],
        ["father", "otec osoby Alois Malý"],
        ["son", null],
      ]
    )
  })
})