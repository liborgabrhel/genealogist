import { setTimeout as wait } from "node:timers/promises"

import { html } from "remix/html-template"

import { renderError } from "../actions/error-page.tsx"
import { type Genealogist } from "../genealogist.server.ts"
import { routes } from "../routes.ts"
import { drawControlsPage } from "./controls-page.ts"
import { EMPTY_ARCHIVE, type FakeArchive } from "./fake-archive.ts"
import { createFakeGenealogist } from "./fake-genealogist.server.ts"
import { createLargeArchive } from "./large-archive.ts"
import { NOVOTNY_FAMILY } from "./novotny-family.ts"

/*
 * The app on made-up data in memory, for trying the pages in a browser (`npm run app:fake`), with a
 * page of controls at `/_fake` that exists only here: the app's router knows nothing of it, and
 * nothing in `app/fake/` is reachable from `createGenealogist()`.
 */

export const CONTROLS_PATH = "/_fake"

const DEFAULT_SLOW_ANSWER = 3000

const ARCHIVES = [
  { key: "novotny", label: "The Novotný family", create: () => NOVOTNY_FAMILY },
  { key: "empty", label: "An empty archive", create: () => EMPTY_ARCHIVE },
  { key: "large", label: "A large archive", create: createLargeArchive },
] as const satisfies readonly {
  create: () => FakeArchive
  key: string
  label: string
}[]

const TROUBLES = [
  { key: "none", label: "Answers as it should" },
  { key: "slow", label: "Answers slowly" },
  { key: "locked", label: "Cannot save, the database is locked" },
  { key: "failing", label: "Fails on every page" },
] as const

type ArchiveKey = (typeof ARCHIVES)[number]["key"]
type Trouble = (typeof TROUBLES)[number]["key"]

/** What a page only draws itself with, which no trouble touches. */
const PAGE_PARTS = new Set(["font", "manifest", "script", "style"])

type Options = {
  nodeEnv: string | undefined
  /** How long a slow answer takes, in milliseconds. */
  slowAnswer?: number
}

/** Starts the app on the Novotný family, without a trouble, behind its page of controls. */
export async function createFakeApp(options: Options): Promise<Genealogist> {
  const { nodeEnv, slowAnswer = DEFAULT_SLOW_ANSWER } = options
  let archiveKey: ArchiveKey = "novotny"
  let trouble: Trouble = "none"
  let app = await startOn(archiveKey)

  function startOn(key: ArchiveKey) {
    const archive = ARCHIVES.find((candidate) => candidate.key === key)!
    return createFakeGenealogist(archive.create(), nodeEnv)
  }

  async function changeArchive(key: ArchiveKey) {
    const next = await startOn(key)
    const previous = app
    app = next
    archiveKey = key
    app.lock(trouble === "locked")
    await previous.close()
  }

  async function answerControls(request: Request, pathname: string) {
    if (pathname === CONTROLS_PATH) return drawControls(archiveKey, trouble)
    if (request.method !== "POST") return notFound()

    const formData = await request.formData()
    if (pathname === `${CONTROLS_PATH}/archive`) {
      const chosen = formData.get("archive")
      if (!isOneOf(ARCHIVES, chosen)) return badRequest("Unknown archive")
      await changeArchive(chosen)
      return backToControls()
    }
    if (pathname === `${CONTROLS_PATH}/trouble`) {
      const chosen = formData.get("trouble")
      if (!isOneOf(TROUBLES, chosen)) return badRequest("Unknown trouble")
      trouble = chosen
      app.lock(trouble === "locked")
      return backToControls()
    }
    return notFound()
  }

  return {
    close: () => app.close(),
    async fetch(request) {
      const { pathname } = new URL(request.url)
      if (
        pathname === CONTROLS_PATH ||
        pathname.startsWith(`${CONTROLS_PATH}/`)
      ) {
        return answerControls(request, pathname)
      }

      if (!PAGE_PARTS.has(request.headers.get("Sec-Fetch-Dest") ?? "")) {
        if (trouble === "slow") await wait(slowAnswer)
        if (trouble === "failing") {
          // As in production, where nobody is told what went wrong.
          return renderError(new Error("The fake app fails"), {
            isDevelopment: false,
          })
        }
      }
      return app.fetch(request)
    },
  }
}

function drawControls(archiveKey: ArchiveKey, trouble: Trouble): Response {
  return drawControlsPage(
    html`<h1>Genealogist on made-up data</h1>
      <p>
        The app on a database in memory, gone when the process stops. Nobody in
        it is real, and the archive in your own database is never opened.
      </p>
      <section>
        <h2>Archive</h2>
        <p>
          Choosing one starts the app again on it, without anything added since.
          The family is the one of the design canvas; the large archive has 248
          persons and a photo of most of them.
        </p>
        <ul>
          ${drawChoices("archive", ARCHIVES, archiveKey)}
        </ul>
        <form method="post" action="${CONTROLS_PATH}/archive">
          <input type="hidden" name="archive" value="${archiveKey}" />
          <button type="submit">Reset the current archive</button>
        </form>
      </section>
      <section>
        <h2>Trouble</h2>
        <p>
          What the app meets on every request but those for its scripts and
          styles. A slow answer takes ${DEFAULT_SLOW_ANSWER / 1000} seconds.
        </p>
        <ul>
          ${drawChoices("trouble", TROUBLES, trouble)}
        </ul>
      </section>
      <section>
        <h2>Pages</h2>
        <p>
          <a href="${routes.home.href()}">Home</a> ·
          <a href="${routes.persons.index.href()}">Persons</a> ·
          <a href="${routes.persons.add.href()}">Add a person</a> ·
          <a href="${routes.photos.index.href()}">Photos</a> ·
          <a href="${routes.photos.add.href()}">Add a photo</a>
        </p>
        <p>
          An id in the family is a readable name, so an address stays the same
          after a reset:
          <a href="${routes.tree.index.href({ treePersonId: "anna-novakova" })}"
            >the tree of Anna Nováková</a
          >,
          <a
            href="${routes.resources.photo.href({ photoId: "anna-svatebni-portret" })}"
            >the file of a photo</a
          >.
        </p>
      </section>`
  )
}

/** One button for each choice, the current one disabled. */
function drawChoices(
  name: "archive" | "trouble",
  choices: readonly { key: string; label: string }[],
  current: string
) {
  return choices.map(({ key, label }) => {
    const isCurrent = key === current
    return html`<li>
      <form method="post" action="${CONTROLS_PATH}/${name}">
        <input type="hidden" name="${name}" value="${key}" />
        <button type="submit" ${isCurrent ? html`disabled` : ""}>
          ${label}
        </button>
        ${isCurrent ? html`<strong>← now</strong>` : ""}
      </form>
    </li>`
  })
}

function isOneOf<Key extends string>(
  choices: readonly { key: Key }[],
  value: unknown
): value is Key {
  return choices.some((choice) => choice.key === value)
}

function backToControls(): Response {
  return new Response(null, {
    headers: { Location: CONTROLS_PATH },
    status: 303,
  })
}

function badRequest(message: string): Response {
  return new Response(message, { status: 400 })
}

function notFound(): Response {
  return new Response("Not Found", { status: 404 })
}