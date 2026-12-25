import { type Handle } from "remix/component"

import { type PersonList } from "../../data/person-list.server.ts"
import { type PersonRecord } from "../../data/person-record.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { shortenId } from "../../utils/shorten-id.ts"
import { PersonFields } from "./person-fields.tsx"
import { type PersonValues } from "./person-form.ts"
import { PersonsPage } from "./persons-page.tsx"
import { hrefToList, toSearchParams } from "./persons-view.ts"

type Props = {
  /** The database refused the change, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The values are what somebody sent and not what the archive has. */
  isUnsaved?: boolean
  person: PersonRecord
  /** The list under the dialog. */
  persons: PersonList
  /** What stands for a missing first name, which tells that the right person is open (12p). */
  role?: string
  values: PersonValues
}

/** The list of persons with the form of one of them over it (12b). */
export function EditPersonPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, isUnsaved, values } = handle.props
    const { person, persons, role } = handle.props
    const { first_name, last_name } = person
    const searchParams = toSearchParams(persons.view)

    return (
      <PersonsPage
        dialog={
          <Dialog
            closeHref={hrefToList(persons.view)}
            isUnsaved={isUnsaved}
            lossNotice={`Změny u osoby ${writePersonName(first_name, last_name)} se neuloží.`}
            recordId={person.id}
          >
            <DialogHeader>
              <DialogTitle isFocused={!isUnsaved}>Upravit osobu</DialogTitle>
              <p>
                {writePersonName(first_name, last_name, role)} ·{" "}
                <code>{shortenId(person.id)}</code>
              </p>
            </DialogHeader>
            <DialogForm
              action={routes.persons.update.href(
                { personId: person.id },
                { searchParams }
              )}
              canRetry={canRetry}
              errors={errors[""]}
            >
              <DialogBody>
                <PersonFields
                  errors={errors}
                  recorded={person}
                  values={values}
                />
                <div>
                  <ButtonLink
                    data-rmx-reset-scroll="manual"
                    href={routes.persons.askToDelete.href(
                      { personId: person.id },
                      { searchParams }
                    )}
                    variant="danger"
                  >
                    Smazat osobu
                  </ButtonLink>
                </div>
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