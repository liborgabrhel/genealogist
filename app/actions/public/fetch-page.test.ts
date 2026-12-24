import * as assert from "remix/assert"
import { describe, it, type TestContext } from "remix/test"

import { fetchPage } from "./fetch-page.ts"

const ADDRESS = "http://localhost/persons"

function answer(testContext: TestContext, run: () => Response) {
  testContext.mock.method(globalThis, "fetch", async () => run())
}

describe("fetching a page for the script", () => {
  it("hands over a server error as a page that is drawn", async (testContext) => {
    answer(
      testContext,
      () =>
        new Response("<h1>Oops!</h1>", {
          headers: { "Content-Type": "text/html" },
          status: 500,
        })
    )
    const response = await fetchPage(ADDRESS, {})

    assert.equal(response.status, 400)
    assert.equal(await response.text(), "<h1>Oops!</h1>")
  })

  it("draws a page of its own for an error without one and for no answer", async (testContext) => {
    let run = () => new Response("Bad Gateway", { status: 502 })
    answer(testContext, () => run())
    const bare = await fetchPage(ADDRESS, {})
    run = () => {
      throw new TypeError("Failed to fetch")
    }
    const silent = await fetchPage(ADDRESS, {})

    assert.match(await bare.text(), /An unexpected error occurred/)
    assert.equal(silent.status, 400)
    assert.match(await silent.text(), /The server did not answer/)
  })

  it("leaves other answers and a request given up on alone", async (testContext) => {
    const page = new Response("", { status: 404 })
    let run = () => page
    answer(testContext, () => run())
    assert.equal(await fetchPage(ADDRESS, {}), page)

    run = () => {
      throw new DOMException("gone", "AbortError")
    }
    await assert.rejects(fetchPage(ADDRESS, { signal: AbortSignal.abort() }))
  })
})