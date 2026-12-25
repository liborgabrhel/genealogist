import { type Handle } from "remix/component"

import { type PersonRecord } from "../../data/person-record.server.ts"
import { type PersonListItem } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { writePersonName } from "../../utils/person-name.ts"
import { shortenId } from "../../utils/shorten-id.ts"
import { PersonFields } from "./person-fields.tsx"
import { type PersonValues } from "./person-form.ts"
import { PersonsPage } from "./persons-page.tsx"

type Props = {
  /** The database refused the change, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The values are what somebody sent and not what the archive has. */
  isUnsaved?: boolean
  person: PersonRecord
  /** The list under the dialog. */
  persons: PersonListItem[]
  values: PersonValues
}

/** The list of persons with the form of one of them over it (12b). */
export function EditPersonPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, isUnsaved, values } = handle.props
    const { person, persons } = handle.props
    const name = writePersonName(person.first_name, person.last_name)

    return (
      <PersonsPage
        dialog={
          <Dialog
            closeHref={routes.persons.index.href()}
            isUnsaved={isUnsaved}
            lossNotice={`Změny u osoby ${name} se neuloží.`}
            recordId={person.id}
          >
            <DialogHeader>
              <DialogTitle isFocused={!isUnsaved}>Upravit osobu</DialogTitle>
              <p>
                {name} · <code>{shortenId(person.id)}</code>
              </p>
            </DialogHeader>
            <DialogForm
              action={routes.persons.update.href({ personId: person.id })}
              canRetry={canRetry}
              errors={errors[""]}
            >
              <DialogBody>
                <PersonFields
                  errors={errors}
                  recorded={person}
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
        title="Upravit osobu"
      />
    )
  }
}