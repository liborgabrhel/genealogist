import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  type OpenDatabase,
  openDatabase,
  runTransaction,
} from "../data/database.server.ts"
import {
  events,
  persons,
  photos,
  photoTypes,
  sentForms,
} from "../data/tables.ts"
import { createGenealogist, type Genealogist } from "../genealogist.server.ts"

const ORIGIN = "http://localhost"
const ADD_PERSON = "/persons/add-person"
const ADD_PHOTO = "/photos/add-photo"

describe("a form sent twice", () => {
  let folder: string
  let app: Genealogist
  /** Beside the app, as another program would have it. */
  let archive: OpenDatabase

  const start = () =>
    createGenealogist({
      DATABASE_PATH: join(folder, "test.sqlite"),
      NODE_ENV: "test",
    })

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), "genealogist-"))
    app = await start()
    archive = openDatabase(join(folder, "test.sqlite"))
  })

  afterEach(async () => {
    await archive.close()
    await app.close()
    rmSync(folder, { recursive: true })
  })

  function request(path: string, init?: RequestInit) {
    const headers = { Accept: "text/html", Origin: ORIGIN }
    return app.fetch(new Request(new URL(path, ORIGIN), { headers, ...init }))
  }

  /** The key the form at the address was drawn with. */
  async function openForm(path: string): Promise<string> {
    const page = await (await request(path)).text()
    const [, key] = /name="formKey" value="([^"]+)"/.exec(page) ?? []
    assert.ok(key)
    return key
  }

  function send(
    path: string,
    fields: Record<string, string | File>,
    init?: RequestInit
  ) {
    const body = new FormData()
    for (const [name, value] of Object.entries(fields)) body.set(name, value)
    return request(path, { body, method: "POST", ...init })
  }

  /** Where the answer leads and what the next page will say. */
  const readOutcome = ({ headers, status }: Response) => ({
    location: headers.get("Location"),
    message: decodeURIComponent(headers.get("Set-Cookie") ?? ""),
    status,
  })

  const countPersons = () => archive.database.query(persons).count()

  it("saves one person and answers both alike", async () => {
    const path = `${ADD_PERSON}?sort=birth`
    const formKey = await openForm(path)
    const fields = { firstName: "Marie", formKey, lastName: "Zkušební" }
    const first = readOutcome(await send(path, fields))
    const second = readOutcome(await send(path, fields))

    assert.equal(first.status, 303)
    assert.match(first.message, /Uloženo — nová osoba Marie Zkušební/)
    assert.deepEqual(second, first)
    assert.equal(await countPersons(), 1)
  })

  it("saves one person when the second comes before the first is answered", async () => {
    const formKey = await openForm(ADD_PERSON)
    const fields = { formKey, lastName: "Zkušební" }
    const answers = await Promise.all([
      send(ADD_PERSON, fields),
      send(ADD_PERSON, fields),
      send(ADD_PERSON, fields),
    ])

    assert.deepEqual(
      answers.map(({ status }) => status),
      [303, 303, 303]
    )
    assert.equal(await countPersons(), 1)
  })

  it("saves the first even when the browser gave up on it", async () => {
    const formKey = await openForm(ADD_PERSON)
    const fields = { formKey, lastName: "Zkušební" }
    const browser = new AbortController()
    const first = send(ADD_PERSON, fields, { signal: browser.signal })
    browser.abort()
    const second = await send(ADD_PERSON, fields)

    assert.equal((await first).status, 303)
    assert.equal(second.status, 303)
    assert.equal(await countPersons(), 1)
  })

  it("saves one photo with its new type", async () => {
    const formKey = await openForm(ADD_PHOTO)
    const fields = {
      file: new File(["obraz"], "svatba.png", { type: "image/png" }),
      formKey,
      name: "Svatba",
      "typeToCreate.name": "rodinná",
    }
    const first = readOutcome(await send(ADD_PHOTO, fields))
    const second = readOutcome(await send(ADD_PHOTO, fields))

    assert.equal(first.status, 303)
    assert.deepEqual(second, first)
    assert.equal(await archive.database.query(photos).count(), 1)
    assert.equal(await archive.database.query(photoTypes).count(), 1)
  })

  it("writes a corrected person and their birth once", async () => {
    const lastName = "Zkušební"
    await send(ADD_PERSON, { lastName })
    const readPerson = () =>
      archive.database.findOne(persons, { where: { last_name: lastName } })
    const path = `/persons/edit-person/${(await readPerson())!.id}`
    const formKey = await openForm(path)
    const fields = { "birth.date": "1931", formKey, lastName }

    const first = readOutcome(await send(path, fields))
    const written = await readPerson()
    const second = readOutcome(await send(path, fields))

    assert.equal(first.status, 303)
    assert.deepEqual(second, first)
    // `updated_at` would tell a second save.
    assert.deepEqual(await readPerson(), written)
    assert.equal(await archive.database.query(events).count(), 1)
  })

  it("is two forms when it was opened twice", async () => {
    for (const formKey of [
      await openForm(ADD_PERSON),
      await openForm(ADD_PERSON),
    ]) {
      await send(ADD_PERSON, { formKey, lastName: "Zkušební" })
    }

    assert.equal(await countPersons(), 2)
  })

  it("is saved again with other values, and once more with the first ones", async () => {
    await send(ADD_PERSON, { lastName: "Zkušební" })
    const person = await archive.database.findOne(persons, {
      where: { last_name: "Zkušební" },
    })
    const path = `/persons/edit-person/${person!.id}`
    const formKey = await openForm(path)

    for (const lastName of ["Zkušená", "Zkušenější", "Zkušená"]) {
      const { message } = readOutcome(await send(path, { formKey, lastName }))
      assert.match(message, new RegExp(`Uloženo — osoba ${lastName}"`))
      const saved = await archive.database.find(persons, person!.id)
      assert.equal(saved?.last_name, lastName)
    }
  })

  it("is saved once what was wrong with it is corrected", async () => {
    const formKey = await openForm(ADD_PERSON)
    const refused = await send(ADD_PERSON, { formKey, lastName: "" })
    const saved = await send(ADD_PERSON, { formKey, lastName: "Zkušební" })

    assert.equal(refused.status, 400)
    assert.equal(saved.status, 303)
    assert.equal(await countPersons(), 1)
  })

  it("saves one person though the app was stopped meanwhile", async () => {
    const formKey = await openForm(ADD_PERSON)
    const fields = { formKey, lastName: "Zkušební" }
    const first = readOutcome(await send(ADD_PERSON, fields))
    await app.close()
    app = await start()

    assert.deepEqual(readOutcome(await send(ADD_PERSON, fields)), first)
    assert.equal(await countPersons(), 1)
  })

  it("is saved and remembered before the app stops", async () => {
    const formKey = await openForm(ADD_PERSON)
    const fields = { formKey, lastName: "Zkušební" }
    const first = send(ADD_PERSON, fields)
    await app.close()
    app = await start()

    assert.equal((await first).status, 303)
    assert.equal((await send(ADD_PERSON, fields)).status, 303)
    assert.equal(await countPersons(), 1)
  })

  it("is another form after an hour", async () => {
    const formKey = await openForm(ADD_PERSON)
    const fields = { formKey, lastName: "Zkušební" }
    const age = (minutes: number) =>
      runTransaction(archive.database, (transaction) =>
        transaction.update(sentForms, formKey, {
          created_at: new Date(Date.now() - minutes * 60 * 1000).toISOString(),
        })
      )

    await send(ADD_PERSON, fields)
    await age(59)
    await send(ADD_PERSON, fields)
    assert.equal(await countPersons(), 1)

    await age(61)
    await send(ADD_PERSON, fields)
    assert.equal(await countPersons(), 2)
  })

  it("is answered though its answer could not be remembered", async (testContext) => {
    const logged = testContext.mock.method(console, "error", () => {})
    const formKey = await openForm(ADD_PERSON)
    await archive.database.exec(
      "CREATE TRIGGER refuse BEFORE INSERT ON sent_forms BEGIN SELECT RAISE(ABORT, 'refused'); END"
    )
    const fields = { formKey, lastName: "Zkušební" }
    const [first, second] = await Promise.all([
      send(ADD_PERSON, fields),
      send(ADD_PERSON, fields),
    ])

    assert.equal(first.status, 303)
    assert.deepEqual(readOutcome(second), readOutcome(first))
    assert.equal(logged.mock.calls.length, 1)
    assert.equal(await countPersons(), 1)
  })

  it("is not known by a key of another shape", async () => {
    const fields = { formKey: "Not a key", lastName: "Zkušební" }
    await send(ADD_PERSON, fields)
    await send(ADD_PERSON, fields)

    assert.equal(await countPersons(), 2)
    assert.equal(await archive.database.query(sentForms).count(), 0)
  })
})