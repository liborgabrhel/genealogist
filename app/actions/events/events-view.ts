import { type EventListView } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import { readPageNumber } from "../../utils/list-page.ts"

/** Reads from the address what of the events is shown. What makes no sense there is the default. */
export function readEventsView({ searchParams }: URL): EventListView {
  return { page: readPageNumber(searchParams) }
}

/** The view as the parameters of an address, without what is the default. */
function toSearchParams({ page }: EventListView): Record<string, string> {
  return page === 1 ? {} : { page: String(page) }
}

/** The address of the events as the view has them. */
export function hrefToEvents(view: EventListView): string {
  return routes.events.index.href(null, { searchParams: toSearchParams(view) })
}