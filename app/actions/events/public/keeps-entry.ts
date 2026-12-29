import { routes } from "../../../routes.ts"

/**
 * Whether a page is drawn with the form of a new event that is open now, and so keeps what is typed in it: the
 * events in another shape, or a dialog over them (15w).
 *
 * @param after The id of the event the form has saved last. After another save it is a new form.
 */
export function keepsEntry(page: string, after: string | undefined): boolean {
  const { pathname, searchParams } = new URL(page)
  const hasEntry =
    pathname === routes.events.addEvent.href() ||
    searchParams.get("from") === "events-form"
  return hasEntry && (searchParams.get("after") ?? undefined) === after
}