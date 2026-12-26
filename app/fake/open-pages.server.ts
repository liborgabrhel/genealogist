import { type FakeArchive } from "./fake-archive.ts"
import { createFakeGenealogist } from "./fake-genealogist.server.ts"
import { NOVOTNY_FAMILY } from "./novotny-family.ts"

/*
 * The pages of the fake app as a test reads them, without a browser and so without a script.
 */

const ORIGIN = "http://localhost"

export type OpenPages = Awaited<ReturnType<typeof openPages>>

export async function openPages(archive: FakeArchive = NOVOTNY_FAMILY) {
  const app = await createFakeGenealogist(archive, "test")

  async function send(path: string, init: RequestInit) {
    const response = await app.fetch(
      new Request(new URL(path, ORIGIN), {
        ...init,
        headers: { Accept: "text/html", Origin: ORIGIN, ...init.headers },
      })
    )
    const page = (await response.text())
      .replaceAll("&amp;", "&")
      .replaceAll("&quot;", '"')
      .replaceAll("\u00A0", " ")
    return { location: response.headers.get("Location"), page, response }
  }

  return {
    close: () => app.close(),
    get: (path: string, headers: Record<string, string> = {}) =>
      send(path, { headers }),
    post: (path: string, fields: Record<string, string | string[]> = {}) => {
      const body = new URLSearchParams()
      for (const [name, values] of Object.entries(fields)) {
        for (const value of [values].flat()) body.append(name, value)
      }
      return send(path, { body, method: "POST" })
    },
    /** The page a redirect leads to, with the message it carries. */
    follow: async (response: Response) => {
      const cookie = response.headers.get("Set-Cookie")?.split(";")[0] ?? ""
      const { page } = await send(response.headers.get("Location")!, {
        headers: { Cookie: cookie },
      })
      return page
    },
    trouble: app.trouble,
  }
}

/** What is read on a page, what is only for a screen reader too, each piece apart by a bar. */
export const readText = (page: string): string =>
  page
    .replaceAll(/<(script|style)\b.*?<\/\1>/gs, "")
    .replaceAll(/<!--.*?-->/gs, "")
    .replaceAll(/<[^>]*>/g, "|")
    .replaceAll(/\s*\|[|\s]*/g, "|")

/** Where the first link with this name leads, or `undefined` when there is none. */
export const findLink = (page: string, name: string): string | undefined =>
  [...page.matchAll(/<a(?=[^>]* href="([^"]*)")[^>]*>(.*?)<\/a>/gs)].find(
    ([, , content]) => content!.replaceAll(/<[^>]*>/g, "").trim() === name
  )?.[1]

/** What the page draws in its dialog. */
export const readDialog = (page: string): string =>
  page.slice(page.indexOf("<dialog"))

/** The values of the options that are chosen. */
export const readChosen = (page: string): string[] =>
  [...page.matchAll(/<input(?=[^>]* checked)[^>]*>/g)].map(
    ([tag]) => / value="([^"]*)"/.exec(tag)![1]!
  )