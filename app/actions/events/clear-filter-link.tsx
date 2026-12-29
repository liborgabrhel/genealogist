import { type Handle } from "remix/component"

import { NO_FILTER } from "../../data/event-filter.ts"
import { type EventListView } from "../../data/event-list.server.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { hrefToChangedEvents } from "./events-view.ts"

type Props = {
  /** Drawn as a button, the one way on from a filter that finds nothing. */
  isButton?: boolean
  isFocused?: boolean
  id?: string
  view: EventListView
}

/** Shows all the events again. The focus goes to the filter, because the link is gone with it (15s). */
export function ClearFilterLink(handle: Handle<Props>) {
  return () => {
    const { id, isButton = false, isFocused, view } = handle.props
    const Link = isButton ? ButtonLink : "a"
    return (
      <Link
        autofocus={isFocused}
        data-filter-focus="eventType"
        data-rmx-reset-focus="manual"
        href={hrefToChangedEvents(view, NO_FILTER)}
        id={id}
      >
        Zrušit filtr
      </Link>
    )
  }
}