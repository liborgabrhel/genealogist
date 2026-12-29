import { type Handle, type RemixNode } from "remix/component"

import { type ListedEvent } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { Button } from "../../ui/public/button/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { TimelineActions } from "../../ui/timeline-actions/component.tsx"
import { toDateActionId } from "../persons/event-link-id.ts"
import {
  type EventsView,
  hrefToDateField,
  toEventsOriginParams,
} from "./events-view.ts"

type Props = {
  event: ListedEvent
  /** The address leads to the first of them. */
  isFocused: boolean
  /** What the event is called on its card. */
  title: string
  view: EventsView
}

/** What can be done about a date nobody knows: fill it in, leave it so, or look for it again (15r). */
export function DateActions(handle: Handle<Props>) {
  return () => {
    const { event, isFocused, title, view } = handle.props
    const { id, isLeftUndated } = event
    const first = { autofocus: isFocused, id: toDateActionId(id) }
    const spokenTitle = <span mix={hiddenTextStyle}>: {title}</span>
    const target = [
      { eventId: id },
      { searchParams: toEventsOriginParams(view) },
    ] as const
    if (isLeftUndated) {
      return (
        <TimelineActions>
          {renderForm(
            routes.events.askForDate.href(...target),
            <Button {...first} size="small" type="submit">
              Označit k dohledání{spokenTitle}
            </Button>
          )}
        </TimelineActions>
      )
    }
    return (
      <TimelineActions tone="warning">
        <ButtonLink
          {...first}
          data-rmx-reset-scroll="manual"
          href={hrefToDateField(id, view)}
          size="small"
        >
          Doplnit datum{spokenTitle}
        </ButtonLink>
        {renderForm(
          routes.events.leaveUndated.href(...target),
          <Button size="small" type="submit" variant="quiet">
            Ponechat datum neznámé{spokenTitle}
          </Button>
        )}
      </TimelineActions>
    )
  }
}

/** Sent twice it says the same, so it carries no key (log 0013). The page stays where it was scrolled. */
function renderForm(action: string, button: RemixNode) {
  return (
    <form action={action} data-rmx-reset-scroll="manual" method="post">
      {button}
    </form>
  )
}