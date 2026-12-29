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

  /** The switch of the theme: the name it shows, and what each button says, sends and is. */
  function readSwitch(page: string) {
    const [form = ""] =
      /<form [^>]*action="\/theme".*?<\/form>/s.exec(page) ?? []
    return {
      name: /Motiv<\/span><span[^>]*>([^<]*)</.exec(form)?.[1],
      buttons: [...form.matchAll(/<button [^>]*>/g)].map(([button]) =>
        ["aria-label", "value", "aria-pressed"].map(
          (name) => new RegExp(` ${name}="([^"]*)"`).exec(button)?.[1]
        )
      ),
    }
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
      ["/tree", undefined, undefined],
      ["/persons", "page", "1"],
      ["/events", undefined, "0"],
      ["/photos", undefined, "0"],
    ])
    // The page of a form that came back with errors.
    assert.deepEqual(readSections(await (await add(" ")).text()), [
      ["/", undefined, undefined],
      ["/tree", undefined, undefined],
      ["/persons", "true", "1"],
      ["/events", undefined, "0"],
      ["/photos", undefined, "0"],
    ])
  })

  it("marks nothing on a page outside of the sections", async () => {
    const sections = readSections(await (await app.get("/nope")).text())

    assert.equal(sections.length, 5)
    assert.ok(sections.every(([, current]) => current === undefined))
  })

  it("offers three themes and says which is chosen, the system's until then", async () => {
    const choices = [
      { chosen: "system", cookie: undefined, name: "Podle systému" },
      { chosen: "light", cookie: "genealogist-theme=light", name: "Světlý" },
      { chosen: "dark", cookie: "genealogist-theme=dark", name: "Tmavý" },
    ]
    for (const { chosen, cookie, name } of choices) {
      const page = await app.get("/", cookie ? { Cookie: cookie } : undefined)

      assert.deepEqual(readSwitch(await page.text()), {
        name,
        buttons: [
          ["Světlý motiv", "light", String(chosen === "light")],
          ["Tmavý motiv", "dark", String(chosen === "dark")],
          ["Motiv podle systému", "system", String(chosen === "system")],
        ],
      })
    }
  })
})