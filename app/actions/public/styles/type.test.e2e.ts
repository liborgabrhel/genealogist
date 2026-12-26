import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { createFakeApp } from "../../../fake/fake-app.server.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** The fake app in two windows, one of which runs no script. */
async function openApp(testContext: TestContext) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const server = await createTestServer(app.fetch)
  const withScript = await testContext.serve(server)
  const context = await withScript
    .context()
    .browser()!
    .newContext({ baseURL: server.baseUrl, javaScriptEnabled: false })
  testContext.after(() => context.close())
  return { withScript, withoutScript: await context.newPage() }
}

/** Each text of the page with the type it is drawn in, in the order of the page. */
const readTypes = (page: Page) =>
  page.evaluate(() => {
    const types: string[] = []
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      const text = texts.currentNode.textContent!.trim()
      const parent = texts.currentNode.parentElement!
      if (!text || parent.closest("script, style, noscript")) continue
      const { fontFamily, fontSize, fontWeight, lineHeight } =
        getComputedStyle(parent)
      types.push(
        `${text}: ${fontWeight} ${fontSize}/${lineHeight} ${fontFamily}`
      )
    }
    return types
  })

describe("the type of a text", () => {
  for (const path of [
    "/persons",
    "/persons/jiri-novak",
    "/persons/add-relationship/jiri-novak",
    "/tree/jiri-novak",
  ]) {
    it(`is the same with the script and without it on ${path}`, async (testContext) => {
      const { withScript, withoutScript } = await openApp(testContext)
      await withScript.goto(path, { waitUntil: "networkidle" })
      await withoutScript.goto(path, { waitUntil: "networkidle" })

      const expected = await readTypes(withoutScript)
      assert.ok(expected.length > 20)
      // An island may write a text of its own, so only a type the server did not send counts.
      const known = new Set(expected)
      const texts = new Set(expected.map((type) => type.split(": ")[0]))
      const changed = (await readTypes(withScript)).filter(
        (type) => texts.has(type.split(": ")[0]!) && !known.has(type)
      )
      assert.equal(changed.join("\n"), "")
    })
  }

  it("has digits of one width in every font, so no style asks for them", async (testContext) => {
    const { withScript } = await openApp(testContext)
    await withScript.goto("/persons", { waitUntil: "networkidle" })

    const fonts = await withScript.evaluate(async () => {
      const line = document.createElement("span")
      line.style.position = "absolute"
      document.body.append(line)
      const measured = []
      for (const font of [
        '400 100px "IBM Plex Sans"',
        '500 100px "IBM Plex Sans"',
        '600 100px "IBM Plex Sans"',
        '400 100px "IBM Plex Mono"',
        '600 100px "Source Serif 4"',
      ]) {
        const files = await document.fonts.load(font, "0123456789")
        line.style.font = font
        const widths = Array.from("0123456789", (digit) => {
          line.textContent = digit.repeat(10)
          return Math.round(line.getBoundingClientRect().width)
        })
        measured.push({
          font,
          isLoaded: files.length > 0,
          widths: new Set(widths).size,
        })
      }
      return measured
    })

    for (const { font, isLoaded, widths } of fonts) {
      assert.ok(isLoaded, font)
      assert.equal(widths, 1, font)
    }
  })
})