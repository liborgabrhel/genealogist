/*
 * How large the family tree is drawn, 1 for 100 %. The browser keeps it in a cookie, because the server
 * has to draw the tree in it at once (log 0024).
 */

export const SMALLEST_SCALE = 0.25
export const LARGEST_SCALE = 2

/** Prefixed, because every app on `localhost` gets the cookies of the others, whatever its port. */
export const TREE_SCALE_COOKIE = "genealogist-tree-scale"

/** The nearest scale the tree may have, as exact as the cookie keeps it. */
export function limitTreeScale(scale: number): number {
  const rounded = Math.round(scale * 10_000) / 10_000
  return Math.min(LARGEST_SCALE, Math.max(SMALLEST_SCALE, rounded))
}

/** What `document.cookie` takes. Without an age it lasts until the browser is closed. */
export function toTreeScaleCookie(scale: number): string {
  return `${TREE_SCALE_COOKIE}=${scale}; Path=/; SameSite=Lax`
}