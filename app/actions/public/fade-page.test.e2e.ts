import * as assert from "remix/assert"
import { createTestServer } from "remix/node-fetch-server/test"
import { describe, it, type TestContext } from "remix/test"

import { CONTROLS_PATH, createFakeApp } from "../../fake/fake-app.server.ts"

type Page = Awaited<ReturnType<TestContext["serve"]>>

/** One fade: which way it came, and what the new page was like when it began. */
type Fade = {
  by: "browser" | "script"
  items: number
  path: string
  scroll: number
}

type Options = {
  /** How long a fade takes here, for a test that has to come in time. */
  duration?: string
  hasFades?: boolean
  hasScript?: boolean
  /** Sends a page in two halves, the second one later. */
  isSentInHalves?: boolean
}

/** The list of 248 persons on the fake app, with every fade written down. */
async function openPersons(
  testContext: TestContext,
  {
    duration,
    hasFades = true,
    hasScript = true,
    isSentInHalves = false,
  }: Options = {}
) {
  const app = await createFakeApp({ nodeEnv: "test" })
  testContext.after(() => app.close())
  const server = await createTestServer(async (request) => {
    const response = await app.fetch(request)
    return isSentInHalves ? sendInHalves(response) : response
  })
  const page = await testContext.serve(server)
  await page.goto(CONTROLS_PATH)
  await page.locator('form:has([value="large"]) button').click()
  await page.waitForLoadState("load")

  await page.addInitScript(watchFades, { duration, hasFades })
  if (!hasScript) {
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script"
        ? route.abort()
        : route.continue()
    )
  }
  await page.goto("/persons", { waitUntil: "networkidle" })
  return page
}

/** Runs in the page before anything of the app. */
function watchFades({
  duration,
  hasFades,
}: Pick<Options, "duration" | "hasFades">) {
  const write = (by: Fade["by"]) => {
    const fades: Fade[] = JSON.parse(sessionStorage.getItem("fades") ?? "[]")
    const items = document.querySelectorAll("main li").length
    fades.push({ by, items, path: location.pathname, scroll: scrollY })
    sessionStorage.setItem("fades", JSON.stringify(fades))
  }
  addEventListener("pagereveal", (event) => {
    if ((event as PageRevealEvent).viewTransition) write("browser")
  })
  if (hasFades) {
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (update) => {
      const transition = start(update)
      void transition.ready.then(() => write("script"))
      return transition
    }
  } else {
    Reflect.deleteProperty(Document.prototype, "startViewTransition")
  }
  if (duration !== undefined) {
    const styles = new CSSStyleSheet()
    styles.replaceSync(
      `::view-transition-old(root), ::view-transition-new(root) { animation-duration: ${duration} !important }`
    )
    document.adoptedStyleSheets.push(styles)
  }
}

async function sendInHalves(response: Response): Promise<Response> {
  if (!response.headers.get("Content-Type")?.startsWith("text/html")) {
    return response
  }
  const html = await response.text()
  const half = html.indexOf("<main") + 200
  const encoder = new TextEncoder()
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(html.slice(0, half)))
      setTimeout(() => {
        controller.enqueue(encoder.encode(html.slice(half)))
        controller.close()
      }, 400)
    },
  })
  return new Response(body, response)
}

const readFades = (page: Page): Promise<Fade[]> =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("fades") ?? "[]"))

/** Waits for the last of the fades, as many as there have to be. */
async function waitForFades(page: Page, count: number): Promise<Fade[]> {
  await page.waitForFunction(
    (expected) =>
      JSON.parse(sessionStorage.getItem("fades") ?? "[]").length >= expected,
    count
  )
  return readFades(page)
}

/** A press during a fade ends it, and Playwright would scroll to find the button under it. */
const waitForEnd = (page: Page) =>
  page.waitForFunction(
    () => !document.documentElement.matches(":active-view-transition")
  )

const openPhotos = (page: Page) =>
  page.getByRole("link", { name: /^Fotky/ }).click()

describe("a page that comes over another one", () => {
  it("fades in by a link, by Back and in the other theme", async (testContext) => {
    const page = await openPersons(testContext)
    await page.evaluate(() => scrollTo(0, 1500))

    await page.getByRole("button", { name: "Tmavý motiv" }).click()
    await waitForFades(page, 1)
    await waitForEnd(page)
    await openPhotos(page)
    await waitForFades(page, 2)
    await page.goBack()
    const fades = await waitForFades(page, 3)

    assert.deepEqual(
      fades.map(({ by, path, scroll }) => ({ by, path, scroll })),
      [
        { by: "script", path: "/persons", scroll: 1500 },
        { by: "script", path: "/photos", scroll: 0 },
        { by: "script", path: "/persons", scroll: 1500 },
      ]
    )
  })

  it("fades in without a script, once all of it is there", async (testContext) => {
    const page = await openPersons(testContext, {
      hasScript: false,
      isSentInHalves: true,
    })

    await openPhotos(page)
    const [first] = await waitForFades(page, 1)
    await waitForEnd(page)
    await page.getByRole("button", { name: "Tmavý motiv" }).click()
    const [, second] = await waitForFades(page, 2)

    const items = await page.locator("main li").count()
    assert.ok(items > 0)
    for (const fade of [first, second]) {
      assert.deepEqual(fade, {
        by: "browser",
        items,
        path: "/photos",
        scroll: 0,
      })
    }
  })

  it("comes at once when less motion is asked for", async (testContext) => {
    for (const hasScript of [true, false]) {
      const page = await openPersons(testContext, { hasScript })
      await page.emulateMedia({ reducedMotion: "reduce" })

      await openPhotos(page)
      await page.getByRole("heading", { level: 1, name: "Fotky" }).waitFor()

      assert.deepEqual(await readFades(page), [])
    }
  })

  it("comes at once in a browser that cannot fade", async (testContext) => {
    const page = await openPersons(testContext, { hasFades: false })

    await openPhotos(page)
    await page.getByRole("heading", { level: 1, name: "Fotky" }).waitFor()

    assert.deepEqual(await readFades(page), [])
  })

  it("lets a press through, which ends the fade", async (testContext) => {
    const page = await openPersons(testContext, { duration: "60s" })
    const link = await page.getByRole("link", { name: "Přehled" }).boundingBox()
    assert.ok(link)

    await openPhotos(page)
    await waitForFades(page, 1)
    await page.mouse.click(link.x + 20, link.y + 10, { delay: 50 })

    await page.waitForURL((url) => url.pathname === "/")
    const [, second] = await waitForFades(page, 2)
    assert.equal(second?.path, "/")
  })
})