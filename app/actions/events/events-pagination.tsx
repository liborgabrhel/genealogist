import { type Handle } from "remix/component"

import { EVENTS_ON_PAGE, type EventList } from "../../data/event-list.server.ts"
import { Pagination } from "../../ui/pagination/component.tsx"
import { writeNumber } from "../../utils/public/count-text.ts"
import { hrefToEvents } from "./events-view.ts"

type Props = {
  events: EventList
  /** Whether it has a frame of its own. */
  isFramed?: boolean
}

/** The way to the other events that were found, when they do not fit on one page. */
export function EventsPagination(handle: Handle<Props>) {
  return () => {
    const { events, isFramed } = handle.props
    const { foundCount, pageCount, rows, view } = events
    if (pageCount === 1) return null
    const first = (view.page - 1) * EVENTS_ON_PAGE + 1
    return (
      <Pagination
        hrefToPage={(page) => hrefToEvents({ ...view, page })}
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