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

  describe("of more generations", () => {
    const RANGE = "ancestors=4&descendants=2"
    const FROM = `from=tree&${RANGE}`

    for (const path of [EDIT, ADD]) {
      it(`leads back to as many, ${path}`, async () => {
        for (const { page } of [
          await pages.get(`${path}?${FROM}`),
          await pages.post(`${path}?${FROM}`),
        ]) {
          assert.equal(readWayOut(page), `${TREE}?${RANGE}`)
          assert.equal(readAction(page), `${path}?${FROM}`)
          assert.ok(page.includes(">Praprarodiče<"))
        }
      })
    }

    it("leads back to as many once it is saved", async () => {
      const relationship = await pages.post(
        `/persons/add-relationship/maly?${FROM}&tree=anna-novakova`,
        { relative: "zdenek-hajek", role: "sibling" }
      )
      assert.equal(relationship.location, `${TREE}?${RANGE}`)

      const person = await pages.post(`${EDIT}?${FROM}`, {
        lastName: "Nováková",
      })
      assert.equal(person.location, `${TREE}?${RANGE}`)
    })

    it("asks about a deletion on the way through the form", async () => {
      const form = await pages.get(`${EDIT}?${FROM}`)
      const question = findLink(readDialog(form.page), "Smazat osobu")
      const { page } = await pages.get(question!)
      assert.equal(readWayOut(page), `${EDIT}?${FROM}`)
    })
  })

  describe("of somebody else", () => {
    const PARENT = "/persons/add-relationship/b-dvorak"
    const isOverAnna = (page: string) =>
      page.includes('href="/persons/anna-novakova"')

    it("leads back to that tree, closed or refused", async () => {
      const path = `${PARENT}?from=tree&tree=anna-novakova&role=parent`
      const { page } = await pages.get(path)
      assert.ok(isOverTree(page) && isOverAnna(page))
      assert.equal(readWayOut(page), TREE)
      assert.equal(readAction(page), path)

      const refused = await pages.post(path)
      assert.equal(refused.response.status, 400)
      assert.equal(readWayOut(refused.page), TREE)
      assert.equal(readAction(refused.page), path)
    })

    it("leads back to that tree once it is saved", async () => {
      const { location } = await pages.post(
        `${PARENT}?from=tree&tree=anna-novakova`,
        { relative: "benes", role: "sibling" }
      )
      assert.equal(location, TREE)
    })

    it("leads to the tree of the person when the other one is gone", async () => {
      const path = `${PARENT}?from=tree&tree=nobody`
      const { page } = await pages.get(path)
      assert.ok(isOverTree(page))
      assert.equal(readWayOut(page), "/tree/b-dvorak")

      const { location } = await pages.post(path, {
        relative: "maly",
        role: "sibling",
      })
      assert.equal(location, "/tree/b-dvorak")
    })
  })

  it("does not exist for somebody who is not in the archive", async () => {
    const { response } = await pages.get(
      "/persons/edit-person/nobody?from=tree"
    )
    assert.equal(response.status, 404)
  })
})