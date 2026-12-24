/**
 * What `aria-current` says about the section at `href` on the page at `path`: `page` on its own
 * page, `true` on one below it.
 */
export function findCurrent(
  href: string,
  path: string
): "page" | "true" | undefined {
  if (path === href) return "page"
  // Every address lies below the home page.
  return href !== "/" && path.startsWith(`${href}/`) ? "true" : undefined
}