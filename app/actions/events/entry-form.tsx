import { type Handle } from "remix/component"

import { routes } from "../../routes.ts"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { FormBeside } from "../../ui/form-beside/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { EventFields } from "../persons/event-fields.tsx"
import { ADD_EVENT_LINK_ID } from "../persons/event-link-id.ts"
import { type EventEntry } from "./event-entry.ts"
import {
  type EventsView,
  hrefToClosedEntry,
  toEventsParams,
} from "./events-view.ts"
import { EntryGuard } from "./public/entry-guard.tsx"

type Props = {
  entry: EventEntry
  /** The writing goes on in it: nothing else on the page asks for the focus. */
  isFocused: boolean
  view: EventsView
}

/**
 * The form of a new event beside the others, for copying a register one entry after another (15w). It stays
 * open after a save, and keeps what is typed while the page beside it changes (log 0033).
 */
export function EntryForm(handle: Handle<Props>) {
  return () => {
    const { entry, isFocused, view } = handle.props
    const { eventTypes, persons, returned, saved, values } = entry
    const { errors = {} } = returned ?? {}
    const start = values.type === "" ? "type" : "date"
    return (
      <FormBeside closeHref={hrefToClosedEntry(view)}>
        <DialogHeader>
          <DialogTitle>Přidat událost</DialogTitle>
          <p>Stačí typ a jedna osoba.</p>
        </DialogHeader>
        <DialogForm
          action={routes.events.createEvent.href(null, {
            searchParams: toEventsParams(view),
          })}
          canRetry={returned?.canRetry}
          draft={returned === undefined ? "kept" : "returned"}
          entryKey={view.entry?.after ?? "first"}
          errors={errors[""]}
          saved={returned === undefined ? saved : undefined}
        >
          <DialogBody>
            <EventFields
              errors={errors}
              eventTypes={eventTypes}
              focused={isFocused && returned === undefined ? start : undefined}
              persons={persons}
              values={values}
            />
          </DialogBody>
          <DialogFooter closeLabel={saved === undefined ? "Zrušit" : "Zavřít"}>
            <SubmitButton waitingLabel="Ukládání…">Uložit</SubmitButton>
          </DialogFooter>
        </DialogForm>
        <EntryGuard
          after={view.entry?.after}
          openerId={ADD_EVENT_LINK_ID}
          start={start}
        />
      </FormBeside>
    )
  }
}