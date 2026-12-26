import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  createFakeGenealogist,
  type FakeGenealogist,
} from "../../fake/fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const ORIGIN = "http://localhost"
const VIEW = "?search=novak&sort=birth&order=descending"
const ADD_PERSON = "/persons/add-person"

describe("the view of the list, on the way through a person", () => {
  let app: FakeGenealogist

  beforeEach(async () => {
    app = await createFakeGenealogist(NOVOTNY_FAMILY, "test")
  })

  afterEach(() => app.close())

  const send = (path: string, fields?: Record<string, string>) =>
    app.fetch(
      new Request(new URL(path, ORIGIN), {
        body: fields && new URLSearchParams(fields),
        headers: { Accept: "text/html", Origin: ORIGIN },
        method: fields ? "POST" : "GET",
      })
    )

  const readPage = async (response: Response) =>
    (await response.text()).replaceAll("&amp;", "&")

  /** Fails unless the form is sent with the view, and every way out of it leads to the address. */
  function checkForm(page: string, path: string, wayOut: string) {
    assert.ok(page.includes(`action="${path}${VIEW}"`))
    const links = page.match(/<a(?=[^>]*data-dialog-close)[^>]*>/g) ?? []
    assert.ok(links.length > 0)
    for (const link of links) assert.ok(link.includes(`href="${wayOut}"`), link)
  }

  it("lies under the form of a new person, also when it comes back", async () => {
    for (const fields of [undefined, { lastName: "" }]) {
      const response = await send(ADD_PERSON + VIEW, fields)
      assert.equal(response.status, fields ? 400 : 200)
      const page = await readPage(response)
      assert.ok(page.includes('href="/persons/eva-novakova?'))
      assert.ok(!page.includes('href="/persons/terezie-novotna?'))
      checkForm(page, ADD_PERSON, `/persons${VIEW}`)
    }

    const response = await send(ADD_PERSON + VIEW, { lastName: "Novák" })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), `/persons${VIEW}`)
  })

  it("goes with the page of a person, and into their form and back", async () => {
    const path = "/persons/petr-novak"
    const form = "/persons/edit-person/petr-novak"
    const list = await readPage(await send(`/persons${VIEW}`))
    assert.ok(list.includes(`href="${path}${VIEW}"`))
    const person = await readPage(await send(path + VIEW))
    assert.ok(person.includes(`href="/persons${VIEW}"`))
    assert.ok(person.includes(`href="${form}${VIEW}"`))
    // The relatives have the same way back.
    assert.ok(person.includes(`href="/persons/anna-novakova${VIEW}"`))

    for (const fields of [undefined, { lastName: "" }]) {
      const response = await send(form + VIEW, fields)
      assert.equal(response.status, fields ? 400 : 200)
      checkForm(await readPage(response), form, path + VIEW)
    }
    const response = await send(form + VIEW, { lastName: "Novák" })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), path + VIEW)
  })
})