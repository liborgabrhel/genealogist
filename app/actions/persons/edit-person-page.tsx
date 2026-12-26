import { type Handle } from "remix/component"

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
import { toOriginParams } from "./dialog-origin.ts"
import { PersonFields } from "./person-fields.tsx"
import { type PersonValues } from "./person-form.ts"
import {
  hrefToPersonOrigin,
  type PersonOrigin,
  PersonOriginPage,
  toPersonOriginParams,
} from "./person-origin.tsx"
import { toSearchParams } from "./persons-view.ts"

type Props = {
  /** The database refused the change, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The values are what somebody sent and not what the archive has. */
  isUnsaved?: boolean
  /** The page under the form, which every way out of it leads to. */
  origin: PersonOrigin
  values: PersonValues
}

/** The form of a person, over their page or over the tree around them (12b). */
export function EditPersonPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, isUnsaved, values } = handle.props
    const { origin } = handle.props
    const { kind, profile, view } = origin
    const { person } = profile
    const { first_name, last_name } = person
    // What stands for a missing first name tells that the right person is open (12p).
    const role = profile.roles.get(person.id)

    return (
      <PersonOriginPage
        dialog={
          <Dialog
            closeHref={hrefToPersonOrigin(kind, person.id, view)}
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
                {
                  searchParams: {
                    ...toSearchParams(view),
                    ...toPersonOriginParams(kind),
                  },
                }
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
                      {
                        searchParams: {
                          ...toSearchParams(view),
                          ...toOriginParams(
                            kind === "tree" ? "tree-form" : "form"
                          ),
                        },
                      }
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
        origin={origin}
        title="Upravit osobu"
      />
    )
  }
}