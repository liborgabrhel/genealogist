import { type PersonListView } from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"

/** The list as it is opened: everybody, by name from A. */
export const DEFAULT_VIEW: PersonListView = {
  search: "",
  sort: "name",
  isDescending: false,
  page: 1,
}

/** Reads the view of the list from the address. What makes no sense there is the default. */
export function readPersonsView({ searchParams }: URL): PersonListView {
  const page = searchParams.get("page") ?? ""
  return {
    search: (searchParams.get("search") ?? "").trim(),
    sort: searchParams.get("sort") === "birth" ? "birth" : "name",
    isDescending: searchParams.get("order") === "descending",
    page: /^[1-9]\d{0,8}$/.test(page) ? Number(page) : 1,
  }
}

/**
 * The view as the parameters of an address, without what is the default. The page of a person and the
 * dialogs carry them too, so that the way back leads to the same list.
 */
export function toSearchParams(view: PersonListView): Record<string, string> {
  return {
    ...(view.search !== "" && { search: view.search }),
    ...(view.sort !== "name" && { sort: view.sort }),
    ...(view.isDescending && { order: "descending" }),
    ...(view.page !== 1 && { page: String(view.page) }),
  }
}

/** The address of the list with a part of the view changed, on its first page unless that is it. */
export function hrefToList(
  view: PersonListView,
  change: Partial<PersonListView> = { page: view.page }
): string {
  const searchParams = toSearchParams({ ...view, page: 1, ...change })
  return routes.persons.index.href(null, { searchParams })
}

/** The address of a person's page, from which the way back leads to the same list. */
export function hrefToPerson(personId: string, view: PersonListView): string {
  return routes.persons.show.href(
    { personId },
    { searchParams: toSearchParams(view) }
  )
}

/** The address of the form of an event over the page of a person, on the way to the same list. */
export function hrefToEvent(
  eventId: string,
  personId: string,
  view: PersonListView
): string {
  return routes.persons.editEvent.href(
    { eventId, personId },
    { searchParams: toSearchParams(view) }
  )
}

/** The address of the overview of a person's relationships, on the way to the same list. */
export function hrefToRelationships(
  personId: string,
  view: PersonListView
): string {
  return routes.persons.relationships.href(
    { personId },
    { searchParams: toSearchParams(view) }
  )
}

/** What brings a deleted relationship back, and then leads to that overview. */
export function hrefToRestoration(
  changeId: string,
  personId: string,
  view: PersonListView
): string {
  return routes.persons.restoreRelationship.href(
    { changeId, personId },
    { searchParams: toSearchParams(view) }
  )
}