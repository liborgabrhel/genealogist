import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { DEFAULT_VIEW, hrefToList, readPersonsView } from "./persons-view.ts"

const read = (search: string) =>
  readPersonsView(new URL(`http://127.0.0.1/persons${search}`))

describe("the address of the list of persons", () => {
  it("says what is searched for, how it is sorted and the page", () => {
    const view = read("?search=novotn%C3%A1&sort=birth&order=descending&page=3")
    assert.deepEqual(view, {
      search: "novotná",
      sort: "birth",
      isDescending: true,
      page: 3,
    })
    assert.deepEqual(read(new URL(hrefToList(view), "http://x").search), view)
  })

  it("is the bare one for the list as it is opened", () => {
    assert.deepEqual(read(""), DEFAULT_VIEW)
    assert.equal(hrefToList(DEFAULT_VIEW), "/persons")
  })

  it("ignores what makes no sense", () => {
    for (const page of ["0", "-1", "1.5", "two", "", "9".repeat(20)]) {
      const view = read(`?search=+&sort=age&order=up&page=${page}`)
      assert.deepEqual(view, DEFAULT_VIEW, page)
    }
  })

  it("starts on the first page when what is listed changes", () => {
    const view = read("?search=mal%C3%BD&page=2")
    assert.equal(
      hrefToList(view, { sort: "birth" }),
      "/persons?search=mal%C3%BD&sort=birth"
    )
    assert.equal(hrefToList(view, { search: "" }), "/persons")
    assert.equal(
      hrefToList(view, { page: 3 }),
      "/persons?search=mal%C3%BD&page=3"
    )
  })
})