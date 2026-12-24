import { Cookie, SetCookie } from "remix/headers"
import { redirect } from "remix/response/redirect"

/** What the app says after an action, on the page the action leads to (10c). */
export type Message = {
  /** What the message offers, _Vrátit_ after a removal: a form that posts to `path`. */
  action?: { label: string; path: string }
  text: string
  /** A `danger` one stays until somebody closes it, the others leave by themselves. */
  tone: "success" | "info" | "danger"
}

const COOKIE_NAME = "genealogist-message"

/**
 * Long enough for the redirect alone. The text can name a person, and every app on `localhost` gets
 * the cookies of the others.
 */
const MAX_AGE = 60

/** A cookie over 4 kB is dropped by the browser, and a letter can take 12 bytes in it. */
const MAX_TEXT_LENGTH = 200

/** Leads to the page that shows what was done, and leaves the message for it. */
export function redirectWithMessage(path: string, message: Message): Response {
  return redirect(path, {
    headers: { "Set-Cookie": toMessageCookie(message) },
    status: 303,
  })
}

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

function encodeMessage({ action, text, tone }: Message): string {
  const letters = [...text]
  const shortText =
    letters.length > MAX_TEXT_LENGTH
      ? `${letters.slice(0, MAX_TEXT_LENGTH - 1).join("")}…`
      : text
  return encodeURIComponent(JSON.stringify({ action, text: shortText, tone }))
}

/** Another program on this computer can write the cookie too, so its shape is not taken for granted. */
function toMessage(value: unknown): Message | undefined {
  if (typeof value !== "object" || value === null) return undefined
  const { action, text, tone } = value as Record<string, unknown>
  if (typeof text !== "string" || text === "") return undefined
  if (tone !== "success" && tone !== "info" && tone !== "danger") {
    return undefined
  }
  return { action: toAction(action), text, tone }
}

function toAction(value: unknown): Message["action"] {
  if (typeof value !== "object" || value === null) return undefined
  const { label, path } = value as Record<string, unknown>
  if (typeof label !== "string" || label === "") return undefined
  // A second slash or a backslash after the first one would lead to another server.
  if (typeof path !== "string" || !/^\/(?![/\\])/.test(path)) return undefined
  return { label, path }
}