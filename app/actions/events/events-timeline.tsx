import { type Handle } from "remix/component"

import { type EventList } from "../../data/event-list.server.ts"
import { Timeline } from "../../ui/timeline/component.tsx"
import { EventCard } from "./event-card.tsx"
import { EventsPagination } from "./events-pagination.tsx"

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
    const { rows, view } = events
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
        <EventsPagination events={events} isFramed />
      </>
    )
  }
}