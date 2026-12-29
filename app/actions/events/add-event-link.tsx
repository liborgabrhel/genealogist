import { type Handle } from "remix/component"

import { ButtonLink } from "../../ui/button-link/component.tsx"
import { FORM_BESIDE_ID } from "../../ui/form-beside/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { ADD_EVENT_LINK_ID } from "../persons/event-link-id.ts"
import {
  type EventsView,
  hrefToEvents,
  hrefToOpenedEntry,
} from "./events-view.ts"

type Props = {
  /** The form is on the page already, and the link leads to it. */
  isOpen: boolean
  view: EventsView
}

/** Opens the form of a new event beside the others. It stays in its place, for the way back (15w). */
export function AddEventLink(handle: Handle<Props>) {
  return () => {
    const { isOpen, view } = handle.props
    return (
      <ButtonLink
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
        href={
          isOpen
            ? `${hrefToEvents(view)}#${FORM_BESIDE_ID}`
            : hrefToOpenedEntry(view)
        }
        id={ADD_EVENT_LINK_ID}
        variant={isOpen ? "secondary" : "primary"}
      >
        <IconPlus />
        Přidat událost
      </ButtonLink>
    )
  }
}