import { Cookie, SetCookie } from "remix/headers"
import { redirect } from "remix/response/redirect"

/** What the app says after an action, on the page the action leads to (10c). */
export type Message = {
  /**
   * What the message offers, _Vrátit_ after a removal: a form that posts to `path`. `focusId` is what
   * it brings back to the page, which gets the focus then.
   */
  action?: { focusId?: string; label: string; path: string }
  /** What follows from it, each on a line of its own (14m). */
  notes?: MessageNote[]
  /** The form it leads to says it, not the app: a dialog that stays open for the next record (15f). */
  isInForm?: boolean
  /** The address it was left for. Another page can be drawn before that one and take it. */
  page?: string
  text: string
  /** A `danger` one stays until somebody closes it, the others leave by themselves. */
  tone: "success" | "info" | "danger"
}

export type MessageNote = {
  text: string
  /**
   * A link after the text. A screen reader can read it without the text, so its `spokenLabel` says
   * whose it is too.
   */
  link?: { label: string; path: string; spokenLabel: string }
}

const COOKIE_NAME = "genealogist-message"

/**
 * Long enough for the redirect alone. The text can name a person, and every app on `localhost` gets
 * the cookies of the others.
 */
const MAX_AGE = 60

/** A cookie over 4 kB is dropped by the browser, and a letter can take 12 bytes in it. */
export const MAX_TEXT_LENGTH = 200

/** The name of the cookie counts too. */
const MAX_COOKIE_LENGTH = 4000

/** With more of them nobody would read it in one look. */
const MAX_NOTES = 3

/** Stands for the app's own address, to tell a path in it from one that leads elsewhere. */
const ANY_ORIGIN = "http://app.invalid"

/** Leads to the page that shows what was done, and leaves the message for it. */
export function redirectWithMessage(path: string, message: Message): Response {
  const page = toAddress(new URL(path, ANY_ORIGIN))
  return redirect(path, {
    headers: { "Set-Cookie": toMessageCookie({ ...message, page }) },
    status: 303,
  })
}

/** The address of a page inside the app, as a message names the one it was left for. */
export const toAddress = ({ pathname, search }: URL): string =>
  pathname + search

/** The message left for the page this request asks for. */
export function readMessage(request: Request): Message | undefined {
  const value = Cookie.from(request.headers.get("Cookie")).get(COOKIE_NAME)
  if (!value) return undefined
  try {
    return toMessage(JSON.parse(decodeURIComponent(value)))
  } catch {
    return undefined
  }
}

/** The `Set-Cookie` that leaves a message, or forgets it when there is none. */
export function toMessageCookie(message: Message | undefined): string {
  return new SetCookie({
    name: COOKIE_NAME,
    value: message === undefined ? "" : encodeMessage(message),
    httpOnly: true,
    maxAge: message === undefined ? 0 : MAX_AGE,
    path: "/",
    sameSite: "Lax",
  }).toString()
}

/** The notes that would make the cookie too long are left out, the last one first. */
function encodeMessage({ notes = [], text, ...message }: Message): string {
  const shortNotes = notes
    .slice(0, MAX_NOTES)
    .map((note) => ({ ...note, text: shorten(note.text) }))
  for (;;) {
    const value = encodeURIComponent(
      JSON.stringify({
        ...message,
        notes: shortNotes.length === 0 ? undefined : shortNotes,
        text: shorten(text),
      })
    )
    if (value.length <= MAX_COOKIE_LENGTH || shortNotes.length === 0) {
      return value
    }
    shortNotes.pop()
  }
}

/** The first of the wordings that a message holds whole, or the last one. The names give way in it. */
export function chooseWording(wordings: string[]): string {
  return (
    wordings.find((wording) => [...wording].length <= MAX_TEXT_LENGTH) ??
    wordings.at(-1)!
  )
}

function shorten(text: string): string {
  const letters = [...text]
  return letters.length > MAX_TEXT_LENGTH
    ? `${letters.slice(0, MAX_TEXT_LENGTH - 1).join("")}…`
    : text
}

/** Another program on this computer can write the cookie too, so its shape is not taken for granted. */
function toMessage(value: unknown): Message | undefined {
  if (typeof value !== "object" || value === null) return undefined
  const { action, isInForm, notes, page, text, tone } = value as Record<
    string,
    unknown
  >
  if (typeof text !== "string" || text === "") return undefined
  if (tone !== "success" && tone !== "info" && tone !== "danger") {
    return undefined
  }
  const knownNotes = Array.isArray(notes)
    ? notes.slice(0, MAX_NOTES).flatMap((note) => toNote(note) ?? [])
    : []
  return {
    action: toAction(action),
    ...(isInForm === true && { isInForm }),
    ...(knownNotes.length > 0 && { notes: knownNotes }),
    page: typeof page === "string" ? page : undefined,
    text,
    tone,
  }
}

function toNote(value: unknown): MessageNote | undefined {
  if (typeof value !== "object" || value === null) return undefined
  const { link, text } = value as Record<string, unknown>
  if (typeof text !== "string" || text === "") return undefined
  const target = toAction(link)
  if (target === undefined) return { text }
  const { spokenLabel } = link as Record<string, unknown>
  return typeof spokenLabel === "string"
    ? { text, link: { ...target, spokenLabel } }
    : { text }
}

function toAction(value: unknown): Message["action"] {
  if (typeof value !== "object" || value === null) return undefined
  const { focusId, label, path } = value as Record<string, unknown>
  if (typeof label !== "string" || label === "") return undefined
  if (typeof path !== "string" || !path.startsWith("/")) return undefined
  // Read as the browser reads it, which drops a tab and takes a backslash for a slash: `/\t/a.test`
  // is another server.
  const url = URL.parse(path, ANY_ORIGIN)
  if (url?.origin !== ANY_ORIGIN || url.pathname.startsWith("//")) {
    return undefined
  }
  return {
    ...(typeof focusId === "string" && { focusId }),
    label,
    path: url.pathname + url.search,
  }
}