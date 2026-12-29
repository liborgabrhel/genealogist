import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { cutListPage, readPageNumber } from "./list-page.ts"

describe("a page of a list", () => {
  it("is the first one unless the address has the number of another", () => {
    const read = (page: string) => readPageNumber(new URLSearchParams({ page }))

    assert.equal(readPageNumber(new URLSearchParams()), 1)
    assert.equal(read("12"), 12)
    for (const page of ["", "0", "-1", "1.5", "two", "01"]) {
      assert.equal(read(page), 1, page)
    }
  })

  it("has only its own rows, and past the end those of the last", () => {
    const rows = ["a", "b", "c"]

    assert.deepEqual(cutListPage(rows, 1, 2), {
      page: 1,
      pageCount: 2,
      rows: ["a", "b"],
    })
    assert.deepEqual(cutListPage(rows, 9, 2), {
      page: 2,
      pageCount: 2,
      rows: ["c"],
    })
    assert.deepEqual(cutListPage([], 3, 2), { page: 1, pageCount: 1, rows: [] })
  })
})