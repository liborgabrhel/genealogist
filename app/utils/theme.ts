import { Cookie, SetCookie } from "remix/headers"

/** The theme somebody chose. Without one the pages follow the system. */
export type Theme = "light" | "dark"

/** Prefixed, because every app on `localhost` gets the cookies of the others, whatever its port. */
const COOKIE_NAME = "genealogist-theme"

/** The longest a browser keeps a cookie: 400 days. */
const MAX_AGE = 400 * 24 * 60 * 60

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark"
}

/** The theme chosen in the browser that asks. */
export function readTheme(request: Request): Theme | undefined {
  const value = Cookie.from(request.headers.get("Cookie")).get(COOKIE_NAME)
  return isTheme(value) ? value : undefined
}

/** The `Set-Cookie` that keeps the theme, or forgets it when there is none. */
export function toThemeCookie(theme: Theme | undefined): string {
  return new SetCookie({
    name: COOKIE_NAME,
    value: theme ?? "",
    httpOnly: true,
    maxAge: theme === undefined ? 0 : MAX_AGE,
    path: "/",
    sameSite: "Lax",
  }).toString()
}