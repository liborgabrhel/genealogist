import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { startTestApp } from "../../test-app.server.ts"

describe("the panel", () => {
  let app: Awaited<ReturnType<typeof startTestApp>>

  beforeEach(async () => {
    app = await startTestApp()
  })

  afterEach(() => app.close())

  /** The sections of the page: the address, what `aria-current` says, and the number. */
  function readSections(page: string) {
    const [navigation = ""] = /<nav.*?<\/nav>/s.exec(page) ?? []
    return [...navigation.matchAll(/<a ([^>]*)>(.*?)<\/a>/gs)].map(
      ([, attributes = "", content = ""]) => [
        /href="([^"]*)"/.exec(attributes)?.[1],
        /aria-current="([^"]*)"/.exec(attributes)?.[1],
        /<span[^>]*>([^<]*)<\/span>/.exec(content)?.[1],
      ]
    )
  }

  /** The buttons of the switch: the theme, whether it is pressed, and what it sends. */
  function readSwitch(page: string) {
    return [...page.matchAll(/<button [^>]*data-theme="[^>]*>/g)].map(
      ([button]) =>
        ["data-theme", "aria-pressed", "value"].map(
          (name) => new RegExp(` ${name}="([^"]*)"`).exec(button)?.[1]
        )
    )
  }

  it("marks the section the page is in and counts its records", async () => {
    const add = (lastName: string) =>
      app.post(
        "/persons/add-person",
        new URLSearchParams({ firstName: "Marie", lastName })
      )
    await add("Nováková")

    assert.deepEqual(readSections(await (await app.get("/persons")).text()), [
      ["/", undefined, undefined],
      ["/persons", "page", "1"],
      ["/photos", undefined, "0"],
    ])
    // The page of a form that came back with errors.
    assert.deepEqual(readSections(await (await add(" ")).text()), [
      ["/", undefined, undefined],
      ["/persons", "true", "1"],
      ["/photos", undefined, "0"],
    ])
  })

  it("marks nothing on a page outside of the sections", async () => {
    for (const path of ["/tree/any", "/nope"]) {
      const sections = readSections(await (await app.get(path)).text())

      assert.equal(sections.length, 3)
      assert.ok(sections.every(([, current]) => current === undefined))
    }
  })

  it("offers both themes until one is chosen, and then the way back", async () => {
    const page = await app.get("/")
    const darkPage = await app.get("/", { Cookie: "genealogist-theme=dark" })

    assert.deepEqual(readSwitch(await page.text()), [
      ["light", "false", "light"],
      ["dark", "false", "dark"],
    ])
    assert.deepEqual(readSwitch(await darkPage.text()), [
      ["light", "false", "light"],
      ["dark", "true", "system"],
    ])
  })
})