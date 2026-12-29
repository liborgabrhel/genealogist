import { type Handle } from "remix/component"

import { type EventRecord } from "../../data/event-record.server.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { describeDate } from "../../utils/describe-date.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { type Suggestion } from "../../utils/public/suggestions.ts"
import { EventFields } from "./event-fields.tsx"
import { type EventValues } from "./event-form.ts"
import {
  type EventOrigin,
  EventOriginPage,
  findNeighbourLinkId,
  hrefToEventForm,
  hrefToEventOrigin,
  hrefToEventQuestion,
} from "./event-origin.tsx"
import { writeEventTitle } from "./event-title.ts"
import { NEW_EVENT_LINK_ID } from "./person-timeline.tsx"

type Props = {
  /** The database refused the event, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The event as the archive has it. */
  event: EventRecord
  /** What is offered as the type. */
  eventTypes: Suggestion[]
  /** The form was opened to fill in the date (15r). */
  isAtDate?: boolean
  /** The form comes back with what was written in it. */
  isUnsaved?: boolean
  /** The page under the dialog, which every way out of it leads to. */
  origin: EventOrigin
  /** Everybody in the archive. */
  persons: PersonChoice[]
  values: EventValues
}

/** The form of an event that is in the archive, over the page it was opened from (15j). */
export function EditEventPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, event, eventTypes } = handle.props
    const { isAtDate = false, isUnsaved = false, origin } = handle.props
    const { persons, values } = handle.props
    const { id, ownerIds, relatedIds, unplacedIds } = event
    const date = describeDate(event.date)
    const title = "Upravit událost"
    return (
      <EventOriginPage
        dialog={
          <Dialog
            closeHref={hrefToEventOrigin(origin)}
            isUnsaved={isUnsaved}
            lossNotice="Změny v téhle události se neuloží."
            // The event may leave the timeline with the save, or the page of it.
            nextFocusId={
              origin.kind === "person"
                ? NEW_EVENT_LINK_ID
                : findNeighbourLinkId(origin, id)
            }
            recordId={id}
          >
            <DialogHeader>
              <DialogTitle isFocused={!isUnsaved && !isAtDate}>
                {title}
              </DialogTitle>
              <p>
                {writeEventTitle(event, persons)}
                {" · "}
                <span aria-hidden="true">{date.text}</span>
                <span mix={hiddenTextStyle}>{date.spoken ?? date.text}</span>
              </p>
            </DialogHeader>
            <DialogForm
              action={hrefToEventForm(origin, id)}
              canRetry={canRetry}
              errors={errors[""]}
            >
              <DialogBody>
                <EventFields
                  errors={errors}
                  eventTypes={eventTypes}
                  focused={isAtDate && !isUnsaved ? "date" : undefined}
                  isShared={
                    ownerIds.length + relatedIds.length + unplacedIds.length > 1
                  }
                  persons={persons}
                  values={values}
                />
                <div>
                  <ButtonLink
                    data-rmx-reset-scroll="manual"
                    href={hrefToEventQuestion(origin, id)}
                    variant="danger"
                  >
                    Smazat událost
                  </ButtonLink>
                </div>
              </DialogBody>
              <DialogFooter>
                <SubmitButton waitingLabel="Ukládání…">Uložit</SubmitButton>
              </DialogFooter>
            </DialogForm>
          </Dialog>
        }
        origin={origin}
        title={title}
      />
    )
  }
}