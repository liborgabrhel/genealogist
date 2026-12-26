import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

describe("the way to a tree", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  beforeEach(async () => {
    app = await startTestApp()
  })

  afterEach(() => app.close())

  const add = (lastName: string) =>
    app.post("/persons/add-person", new URLSearchParams({ lastName }))

  /** Where `/tree` leads a browser with the cookie. */
  const open = async (cookie?: string) => {
    const response = await app.get(
      "/tree",
      cookie === undefined ? undefined : { Cookie: cookie }
    )
    return response.headers.get("Location")
  }

  const readPage = async (path: string) => (await app.get(path)).text()

  /** The addresses of the persons in the list, by their last name. */
  const listPersons = async () =>
    Object.fromEntries(
      [
        ...(await readPage("/persons")).matchAll(
          /href="\/persons\/([a-z0-9]+)[^"]*"[^>]*>(?:<[^>]*>)*([^<]+)/g
        ),
      ].map(([, id = "", name = ""]) => [name.trim(), id])
    )

  it("offers to add somebody to an empty archive", async () => {
    const response = await app.get("/tree")
    const page = await response.text()

    assert.equal(response.status, 200)
    assert.match(page, /Zatím tu nejsou žádné osoby/)
    assert.match(page, /href="\/persons\/add-person"/)
  })

  it("leads to whoever was edited last, until some tree was shown", async () => {
    await add("Dvořák")
    await add("Hájek")
    const { Dvořák, Hájek } = await listPersons()
    assert.equal(await open(), `/tree/${Hájek}`)

    const shown = await app.get(`/tree/${Dvořák}`)
    const cookie = shown.headers.get("Set-Cookie")!
    assert.match(cookie, /Max-Age=[1-9].*HttpOnly|HttpOnly.*Max-Age=[1-9]/)
    assert.equal(await open(cookie.split(";")[0]), `/tree/${Dvořák}`)
  })

  it("leads to another tree when the person is gone", async () => {
    await add("Dvořák")
    const { Dvořák } = await listPersons()

    assert.equal(
      await open("genealogist-tree-person=deleted"),
      `/tree/${Dvořák}`
    )
  })

  it("does not keep a tree of nobody", async () => {
    const response = await app.get("/tree/any")

    assert.equal(response.status, 404)
    assert.equal(response.headers.get("Set-Cookie"), null)
  })
})