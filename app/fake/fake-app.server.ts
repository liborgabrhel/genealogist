import { setTimeout as wait } from "node:timers/promises"

import { html } from "remix/html-template"

import {
  DEFAULT_VIEW,
  hrefToRestoration,
} from "../actions/persons/persons-view.ts"
import { writeRelationshipRestoration } from "../actions/persons/relationship-deletion-sentences.ts"
import { writeRestoration } from "../actions/persons/restoration-sentences.ts"
import { type Restoration } from "../data/person-deletion.server.ts"
import { type Genealogist } from "../genealogist.server.ts"
import { routes } from "../routes.ts"
import { type Message, redirectWithMessage } from "../utils/message.ts"
import { drawControlsPage } from "./controls-page.ts"
import { EMPTY_ARCHIVE, type FakeArchive } from "./fake-archive.ts"
import {
  createFakeGenealogist,
  type DatabaseTrouble,
} from "./fake-genealogist.server.ts"
import { createLargeArchive } from "./large-archive.ts"
import { MARRIED_PAIR } from "./married-pair.ts"
import { NOVOTNY_FAMILY } from "./novotny-family.ts"
import { TANGLED_FAMILY } from "./tangled-family.ts"

/*
 * The app on made-up data in memory, for trying the pages in a browser (`pnpm app:fake`), with a
 * page of controls at `/_fake` that exists only here: the app's router knows nothing of it, and
 * nothing in `app/fake/` is reachable from `createGenealogist()`.
 */

export const CONTROLS_PATH = "/_fake"

const DEFAULT_SLOW_ANSWER = 3000

/** Shaped as an id of the app, and nobody's. */
const MISSING_ID = "cm5xq2v8k0000356oh1zt904"

const WHOLE_JOSEF: Restoration = {
  person: { id: "josef-novotny", first_name: "Josef", last_name: "Novotný" },
  missingRelationships: 0,
  missingRelatives: [],
  unnamedRelatives: 0,
  clashingRelatives: [],
  missingLinks: 0,
}

const ARCHIVES = [
  { key: "novotny", label: "The Novotný family", create: () => NOVOTNY_FAMILY },
  { key: "empty", label: "An empty archive", create: () => EMPTY_ARCHIVE },
  { key: "pair", label: "A married pair", create: () => MARRIED_PAIR },
  { key: "tangled", label: "A tangled family", create: () => TANGLED_FAMILY },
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
  { key: "unreadable", label: "Cannot read the database either" },
  { key: "broken", label: "Fails on every page, a table is missing" },
] as const

const MESSAGES = [
  {
    key: "saved",
    label: "Saved",
    message: {
      text: "Uloženo — 3 změny v osobě Anna Nováková",
      tone: "info",
    },
  },
  {
    key: "deleted",
    label: "Deleted, with a way back",
    message: {
      action: {
        label: "Vrátit",
        path: routes.persons.restore.href({ changeId: MISSING_ID }),
      },
      text: "Smazáno — osoba Josef Novotný",
      tone: "success",
    },
  },
  {
    key: "restored",
    label: "Brought back, but not whole",
    message: writeRestoration(
      {
        ...WHOLE_JOSEF,
        missingRelationships: 2,
        missingRelatives: [
          { first_name: "Marie", last_name: "Novotná" },
          { first_name: "Karel", last_name: "Novotný" },
        ],
        missingLinks: 1,
      },
      DEFAULT_VIEW
    ),
  },
  {
    key: "clashed",
    label: "Brought back, without a relationship that would close a circle",
    message: writeRestoration(
      {
        ...WHOLE_JOSEF,
        clashingRelatives: [
          {
            id: "petr-novak",
            first_name: "Petr",
            last_name: "Novák",
            type: "child",
          },
        ],
      },
      DEFAULT_VIEW
    ),
  },
  {
    key: "refused",
    label: "A relationship that does not come back",
    message: writeRelationshipRestoration(
      {
        id: MISSING_ID,
        missingIds: [],
        note: null,
        outcome: "circle",
        people: new Map([
          [
            "josef-novotny",
            { first_name: "Josef", gender: "male", last_name: "Novotný" },
          ],
          [
            "anna-novakova",
            { first_name: "Anna", gender: "female", last_name: "Nováková" },
          ],
        ]),
        personId: "anna-novakova",
        relativeId: "josef-novotny",
        type: "parent",
      },
      hrefToRestoration(MISSING_ID, "anna-novakova", DEFAULT_VIEW)
    ),
  },
  {
    key: "failed",
    label: "Failed",
    message: {
      text: "Nahrání selhalo — soubor je větší než 50 MB",
      tone: "danger",
    },
  },
] as const satisfies readonly { key: string; label: string; message: Message }[]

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
    app.trouble(toDatabaseTrouble(trouble))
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
      app.trouble(toDatabaseTrouble(trouble))
      return backToControls()
    }
    if (pathname === `${CONTROLS_PATH}/message`) {
      const chosen = formData.get("message")
      const choice = MESSAGES.find(({ key }) => key === chosen)
      if (choice === undefined) return badRequest("Unknown message")
      return redirectWithMessage(routes.persons.index.href(), choice.message)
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

      const isPagePart = PAGE_PARTS.has(
        request.headers.get("Sec-Fetch-Dest") ?? ""
      )
      if (trouble === "slow" && !isPagePart) await wait(slowAnswer)
      return app.fetch(request)
    },
  }
}

/** The troubles that are the database's. */
function toDatabaseTrouble(trouble: Trouble): DatabaseTrouble | undefined {
  return trouble === "none" || trouble === "slow" ? undefined : trouble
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
        <h2>Messages</h2>
        <p>
          What the app says after an action, on the list of persons. Nothing was
          deleted before the second one, so its way back says that it is too
          late. The last one has no action of the app behind it so far.
        </p>
        <ul>
          ${drawChoices("message", MESSAGES)}
        </ul>
      </section>
      <section>
        <h2>Pages</h2>
        <p>
          <a href="${routes.home.href()}">Home</a> ·
          <a href="${routes.persons.index.href()}">Persons</a> ·
          <a href="${routes.persons.add.href()}">Add a person</a> ·
          <a href="${routes.persons.show.href({ personId: "anna-novakova" })}"
            >A person with everything</a
          >,
          <a href="${routes.persons.show.href({ personId: "b-dvorak" })}"
            >with nothing</a
          >,
          <a href="${routes.persons.show.href({ personId: "maly" })}"
            >without a first name</a
          >,
          <a href="${routes.persons.show.href({ personId: "josef-novotny" })}"
            >with nine children</a
          >,
          <a href="${routes.persons.show.href({ personId: "vojtech-novotny" })}"
            >with an event nobody has said whose it is</a
          >
          ·
          <a
            href="${routes.persons.askToDelete.href({ personId: "josef-novotny" })}"
            >Delete a person with everything</a
          >,
          <a href="${routes.persons.askToDelete.href({ personId: "b-dvorak" })}"
            >with nothing</a
          >
          ·
          <a
            href="${routes.persons.relationships.href({ personId: "anna-novakova" })}"
            >Relationships with siblings from the parents</a
          >,
          <a
            href="${routes.persons.relationships.href({ personId: "alois-maly" })}"
            >with a sibling who need not be written down</a
          >,
          <a
            href="${routes.persons.relationships.href({ personId: "zdenek-hajek" })}"
            >with somebody in two of them, a long note and every kind of a
            sibling</a
          >,
          <a
            href="${routes.persons.relationships.href({ personId: "frantisek-novotny-ml" })}"
            >with a sibling who may be only a stepsibling</a
          >,
          <a
            href="${routes.persons.relationships.href({ personId: "josef-novotny" })}"
            >with nine children</a
          >,
          <a
            href="${routes.persons.relationships.href({ personId: "b-dvorak" })}"
            >without any</a
          >
          ·
          <a href="${routes.tree.open.href()}">The tree shown last</a>,
          <a href="${routes.tree.index.href({ treePersonId: "anna-novakova" })}"
            >with eight siblings</a
          >,
          <a href="${routes.tree.index.href({ treePersonId: "zdenek-hajek" })}"
            >with three parents and a half-sibling</a
          >,
          <a href="${routes.tree.index.href({ treePersonId: "josef-novotny" })}"
            >wider than the window</a
          >,
          <a href="${routes.tree.index.href({ treePersonId: "maly" })}"
            >of somebody without a first name</a
          >,
          <a href="${routes.tree.index.href({ treePersonId: "b-dvorak" })}"
            >with nobody else</a
          >,
          <a href="${routes.tree.index.href({ treePersonId: "viktor-vrana" })}"
            >with a circle, in the tangled family only</a
          >
          ·
          <a href="${routes.photos.index.href()}">Photos</a> ·
          <a href="${routes.photos.add.href()}">Add a photo</a>
        </p>
        <p>
          An id in the family is a readable name, so an address stays the same
          after a reset:
          <a
            href="${routes.resources.photo.href({ photoId: "anna-svatebni-portret" })}"
            >the file of a photo</a
          >.
        </p>
        <p>
          Records that do not exist:
          <a href="${routes.persons.show.href({ personId: MISSING_ID })}"
            >a person</a
          >,
          <a
            href="${routes.persons.editRelationship.href({ relationshipId: MISSING_ID })}"
            >a relationship</a
          >,
          <a href="${routes.photos.edit.href({ photoId: MISSING_ID })}"
            >a photo</a
          >,
          <a href="${routes.tree.index.href({ treePersonId: MISSING_ID })}"
            >a tree</a
          >.
        </p>
      </section>`
  )
}

/** One button for each choice, the current one disabled. */
function drawChoices(
  name: "archive" | "message" | "trouble",
  choices: readonly { key: string; label: string }[],
  current?: string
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