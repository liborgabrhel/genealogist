import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import {
  findLink,
  openPages,
  type OpenPages,
  readDialog,
} from "../../fake/open-pages.server.ts"

const TREE = "/tree/anna-novakova"
const PAGE = "/persons/anna-novakova"
const EDIT = "/persons/edit-person/anna-novakova"
const DELETE = "/persons/delete-person/anna-novakova"
const ADD = "/persons/add-relationship/anna-novakova"

const readWayOut = (page: string) =>
  /data-dialog-close[^>]*href="([^"]+)"/.exec(page)?.[1]

const readAction = (page: string) =>
  /<form[^>]* action="([^"]+)"/.exec(readDialog(page))?.[1]

const isOverTree = (page: string) => page.includes('data-tree=""')

describe("a dialog opened from a tree", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages()
  })

  after(() => pages.close())

  for (const path of [EDIT, ADD]) {
    it(`lies over the tree and leads back to it, ${path}`, async () => {
      const { page } = await pages.get(`${path}?from=tree`)

      assert.ok(isOverTree(page))
      assert.equal(readWayOut(page), TREE)
      assert.equal(readAction(page), `${path}?from=tree`)
      assert.match(page, /<a aria-current="true" href="\/tree"/)
    })

    it(`lies over the page of the person otherwise, ${path}`, async () => {
      const { page } = await pages.get(path)

      assert.ok(!isOverTree(page))
      assert.equal(readWayOut(page), PAGE)
      assert.equal(readAction(page), path)
      assert.match(page, /<a aria-current="true" href="\/persons"/)
    })

    it(`stays over the tree when it comes back with errors, ${path}`, async () => {
      const { page, response } = await pages.post(`${path}?from=tree`)

      assert.equal(response.status, 400)
      assert.ok(isOverTree(page))
      assert.equal(readWayOut(page), TREE)
      assert.equal(readAction(page), `${path}?from=tree`)
    })
  }

  it("leads back to the tree once it is saved", async () => {
    const relationship = await pages.post(`${ADD}?from=tree`, {
      relative: "b-dvorak",
      role: "sibling",
    })
    assert.equal(relationship.location, TREE)

    const person = await pages.post("/persons/edit-person/b-dvorak?from=tree", {
      lastName: "Dvořák",
    })
    assert.equal(person.location, "/tree/b-dvorak")
  })

  it("asks about a deletion on the way through the form", async () => {
    const form = await pages.get(`${EDIT}?from=tree`)
    const question = findLink(readDialog(form.page), "Smazat osobu")
    assert.equal(question, `${DELETE}?from=tree-form`)

    const { page } = await pages.get(question!)
    assert.ok(isOverTree(page))
    assert.equal(readWayOut(page), `${EDIT}?from=tree`)
    assert.equal(readAction(page), `${DELETE}?from=tree-form`)
  })

  it("does not exist for somebody who is not in the archive", async () => {
    const { response } = await pages.get(
      "/persons/edit-person/nobody?from=tree"
    )
    assert.equal(response.status, 404)
  })
})