import { Cookie, SetCookie } from "remix/headers"

/*
 * Whose tree somebody looked at last, so that the panel leads back to it. The browser keeps it, because
 * it belongs to whoever is looking, not to the archive.
 */

/** Prefixed, because every app on `localhost` gets the cookies of the others, whatever its port. */
const COOKIE_NAME = "genealogist-tree-person"

/** The longest a browser keeps a cookie: 400 days. */
const MAX_AGE = 400 * 24 * 60 * 60

/** The id of the person, who may have been deleted since. */
export function readTreePersonId(request: Request): string | undefined {
  return (
    Cookie.from(request.headers.get("Cookie")).get(COOKIE_NAME) || undefined
  )
}

/** The `Set-Cookie` that keeps whose tree is shown. */
export function toTreePersonCookie(personId: string): string {
  return new SetCookie({
    name: COOKIE_NAME,
    value: personId,
    httpOnly: true,
    maxAge: MAX_AGE,
    path: "/",
    sameSite: "Lax",
  }).toString()
}