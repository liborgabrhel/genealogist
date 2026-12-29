import { type Handle } from "remix/component"

import { EVENTS_ON_PAGE } from "../../data/event-list.server.ts"
import { Pagination } from "../../ui/pagination/component.tsx"
import { writeNumber } from "../../utils/public/count-text.ts"
import { type ShownEvents, hrefToEvents } from "./events-view.ts"

type Props = {
  events: ShownEvents
  /** Whether it has a frame of its own. */
  isFramed?: boolean
}

/** Where the events start on the page, under a form that stands over them. */
export const EVENTS_ID = "events"

/** The way to the other events that were found, when they do not fit on one page. */
export function EventsPagination(handle: Handle<Props>) {
  return () => {
    const { events, isFramed } = handle.props
    const { foundCount, pageCount, rows, view } = events
    if (pageCount === 1) return null
    const first = (view.page - 1) * EVENTS_ON_PAGE + 1
    return (
      <Pagination
        // A form over the events would be what the next page starts with.
        hrefToPage={(page) =>
          `${hrefToEvents({ ...view, page })}${view.entry ? `#${EVENTS_ID}` : ""}`
        }
        isFramed={isFramed}
        label="Strany seznamu"
        page={view.page}
        pageCount={pageCount}
      >
        {writeNumber(first)}–{writeNumber(first + rows.length - 1)} z{" "}
        {writeNumber(foundCount)}
      </Pagination>
    )
  }
}