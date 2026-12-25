import { type Handle } from "remix/component"

import { type EventListItem } from "../../data/events.server.ts"
import { type PersonList } from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { OtherEvents } from "./other-events.tsx"
import { PersonFields } from "./person-fields.tsx"
import { EMPTY_PERSON, type PersonValues } from "./person-form.ts"
import { PersonsPage } from "./persons-page.tsx"
import { hrefToList, toSearchParams } from "./persons-view.ts"

type Props = {
  /** The database refused the person, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The events a person can be linked to. */
  events: EventListItem[]
  /** The names a type of a new event is offered from. */
  eventTypes: string[]
  /** The list under the dialog. */
  persons: PersonList
  /** What the form was sent with, when it comes back with errors. */
  values?: PersonValues
}

const NOT_RECORDED = { birth: null, death: null }

/** The list of persons with the form for a new one over it (12f). */
export function AddPersonPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, events, eventTypes, persons } = handle.props
    const searchParams = toSearchParams(persons.view)
    const isUnsaved = handle.props.values !== undefined
    const values = handle.props.values ?? EMPTY_PERSON

    return (
      <PersonsPage
        dialog={
          <Dialog
            closeHref={hrefToList(persons.view)}
            isUnsaved={isUnsaved}
            lossNotice="Nová osoba se neuloží."
          >
            <DialogHeader>
              <DialogTitle>Přidat osobu</DialogTitle>
              <p>Stačí příjmení.</p>
            </DialogHeader>
            <DialogForm
              action={routes.persons.create.href(null, { searchParams })}
              canRetry={canRetry}
              errors={errors[""]}
            >
              <DialogBody>
                <PersonFields
                  errors={errors}
                  isFocused={!isUnsaved}
                  recorded={NOT_RECORDED}
                  values={values}
                />
                <OtherEvents
                  errors={errors}
                  events={events}
                  eventTypes={eventTypes}
                  values={values}
                />
              </DialogBody>
              <DialogFooter>
                <SubmitButton waitingLabel="Ukládání…">Uložit</SubmitButton>
              </DialogFooter>
            </DialogForm>
          </Dialog>
        }
        persons={persons}
        title="Přidat osobu"
      />
    )
  }
}