import * as assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { openPages, type OpenPages } from "../../fake/open-pages.server.ts"
import { presetRole, readRelationshipPreset } from "./relationship-preset.ts"

const ADD = "/persons/add-relationship/anna-novakova"

describe("what the address says of the form of a relationship", () => {
  let pages: OpenPages

  before(async () => {
    pages = await openPages()
  })

  after(() => pages.close())

  const readRole = (page: string) =>
    /<input(?=[^>]* checked)[^>]* name="role" value="([^"]*)"/.exec(page)?.[1]

  it("is chosen, and nothing in the form counts as written", async () => {
    const { page } = await pages.get(`${ADD}?role=parent`)
    assert.equal(readRole(page), "parent")
    assert.match(page, /"isUnsaved":false/)
  })

  it("is nothing when the form does not know it", async () => {
    const { page } = await pages.get(`${ADD}?role=neighbour`)
    assert.equal(readRole(page), undefined)
  })

  it("does not take the place of what was sent", async () => {
    const { page } = await pages.post(`${ADD}?role=parent`, { role: "child" })
    assert.equal(readRole(page), "child")
    assert.match(page, /"isUnsaved":true/)
  })

  it("is added to an address that says something already", () => {
    const href = presetRole(`${ADD}?from=tree`, "parent")
    assert.equal(href, `${ADD}?from=tree&role=parent`)
    const preset = readRelationshipPreset(new URL(href, "http://localhost"))
    assert.equal(preset?.role, "parent")
  })

  it("comes with the kind of a partner and the person, who can still be one", async () => {
    const readForm = async (relative: string) => {
      const { page } = await pages.get(
        `${ADD}?role=partner&partnership=spouse&with=${relative}`
      )
      assert.match(page, /"isUnsaved":false/)
      assert.match(page, new RegExp(`action="[^"]*&with=${relative}"`))
      return {
        partnership:
          /<input(?=[^>]* checked)[^>]* name="partnership" value="([^"]*)"/.exec(
            page
          )?.[1],
        relative: /<option(?=[^>]* selected)[^>]* value="([^"]+)"/.exec(
          page
        )?.[1],
        role: readRole(page),
      }
    }
    const chosen = { partnership: "spouse", role: "partner" }

    assert.deepEqual(await readForm("karel-hajek"), {
      ...chosen,
      relative: "karel-hajek",
    })
    // Her husband already, and somebody who is gone.
    for (const relative of ["jiri-novak", "nikdo"]) {
      assert.deepEqual(await readForm(relative), {
        ...chosen,
        relative: undefined,
      })
    }
  })
})