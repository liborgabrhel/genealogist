import { type Handle } from "remix/component"

import { EVENTS_ON_PAGE, type EventList } from "../../data/event-list.server.ts"
import { Pagination } from "../../ui/pagination/component.tsx"
import { Timeline } from "../../ui/timeline/component.tsx"
import { writeNumber } from "../../utils/public/count-text.ts"
import { EventCard } from "./event-card.tsx"
import { hrefToEvents } from "./events-view.ts"

/** The events of one page along a line, and the way to the others (15p). */
export function EventsTimeline(handle: Handle<{ events: EventList }>) {
  return () => {
    const { eventCount, pageCount, rows, view } = handle.props.events
    const first = (view.page - 1) * EVENTS_ON_PAGE + 1
    return (
      <>
        <Timeline hasCards>
          {rows.map((event) => (
            <EventCard event={event} key={event.id} />
          ))}
        </Timeline>
        {pageCount > 1 && (
          <Pagination
            hrefToPage={(page) => hrefToEvents({ ...view, page })}
            isFramed
            label="Strany událostí"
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