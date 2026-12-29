import { type Handle } from "remix/component"

import { EVENTS_ON_PAGE, type EventList } from "../../data/event-list.server.ts"
import { Pagination } from "../../ui/pagination/component.tsx"
import { Timeline } from "../../ui/timeline/component.tsx"
import { writeNumber } from "../../utils/public/count-text.ts"
import { EventCard } from "./event-card.tsx"
import { hrefToEvents } from "./events-view.ts"

type Props = {
  events: EventList
  /** The event the address leads to. */
  focusedId?: string
  isFocusAtDate?: boolean
}

/** The events of one page along a line, and the way to the others (15p). */
export function EventsTimeline(handle: Handle<Props>) {
  return () => {
    const { events, focusedId, isFocusAtDate = false } = handle.props
    const { eventCount, pageCount, rows, view } = events
    const first = (view.page - 1) * EVENTS_ON_PAGE + 1
    return (
      <>
        <Timeline hasCards>
          {rows.map((event) => (
            <EventCard
              event={event}
              focused={
                event.id !== focusedId
                  ? undefined
                  : isFocusAtDate
                    ? "date"
                    : "form"
              }
              key={event.id}
              view={view}
            />
          ))}
        </Timeline>
        {pageCount > 1 && (
          <Pagination
            hrefToPage={(page) => hrefToEvents({ ...view, page })}
            isFramed
            label="Strany seznamu"
            page={view.page}
            pageCount={pageCount}
          >
            {writeNumber(first)}–{writeNumber(first + rows.length - 1)} z{" "}
            {writeNumber(eventCount)}
          </Pagination>
        )}
      </>
    )
  }
}