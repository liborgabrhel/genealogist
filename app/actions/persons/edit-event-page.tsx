import { type Handle } from "remix/component"

import { type EventRecord } from "../../data/event-record.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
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
import { writeEventTitle } from "./event-title.ts"
import { PersonPage } from "./person-page.tsx"
import { NEW_EVENT_LINK_ID } from "./person-timeline.tsx"
import { hrefToPerson, toSearchParams } from "./persons-view.ts"

type Props = {
  /** The database refused the event, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The event as the archive has it. */
  event: EventRecord
  /** What is offered as the type. */
  eventTypes: Suggestion[]
  /** The form comes back with what was written in it. */
  isUnsaved?: boolean
  /** Everybody in the archive. */
  persons: PersonChoice[]
  /** Whose page lies under the dialog. */
  profile: PersonProfile
  values: EventValues
  /** The list on the way to which the page is. */
  view: PersonListView
}

/** The form of an event that is in the archive, over the page of the person it was opened from (15j). */
export function EditEventPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, event, eventTypes } = handle.props
    const { isUnsaved = false, persons, profile, values, view } = handle.props
    const { id, ownerIds, relatedIds, unplacedIds } = event
    const { id: personId } = profile.person
    const date = describeDate(event.date)
    const title = "Upravit událost"
    return (
      <PersonPage
        dialog={
          <Dialog
            closeHref={hrefToPerson(personId, view)}
            isUnsaved={isUnsaved}
            lossNotice="Změny v téhle události se neuloží."
            // The event may leave the timeline with the save.
            nextFocusId={NEW_EVENT_LINK_ID}
            recordId={id}
          >
            <DialogHeader>
              <DialogTitle isFocused={!isUnsaved}>{title}</DialogTitle>
              <p>
                {writeEventTitle(event, persons)}
                {" · "}
                <span aria-hidden="true">{date.text}</span>
                <span mix={hiddenTextStyle}>{date.spoken ?? date.text}</span>
              </p>
            </DialogHeader>
            <DialogForm
              action={routes.persons.updateEvent.href(
                { eventId: id, personId },
                { searchParams: toSearchParams(view) }
              )}
              canRetry={canRetry}
              errors={errors[""]}
            >
              <DialogBody>
                <EventFields
                  errors={errors}
                  eventTypes={eventTypes}
                  isShared={
                    ownerIds.length + relatedIds.length + unplacedIds.length > 1
                  }
                  persons={persons}
                  values={values}
                />
                <div>
                  <ButtonLink
                    data-rmx-reset-scroll="manual"
                    href={routes.persons.askToDeleteEvent.href(
                      { eventId: id, personId },
                      { searchParams: toSearchParams(view) }
                    )}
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
        profile={profile}
        title={title}
        view={view}
      />
    )
  }
}