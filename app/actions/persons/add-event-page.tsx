import { type Handle } from "remix/component"

import { routes } from "../../routes.ts"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { type Suggestion } from "../../utils/public/suggestions.ts"
import { EventFields } from "./event-fields.tsx"
import { type EventValues } from "./event-form.ts"
import { type EventPreset, toEventPresetParams } from "./event-preset.ts"
import {
  hrefToPersonOrigin,
  type PersonOrigin,
  PersonOriginPage,
  toPersonOriginParams,
} from "./person-origin.tsx"
import { toSearchParams } from "./persons-view.ts"

type Props = {
  /** The database refused the event, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** What is offered as the type. */
  eventTypes: Suggestion[]
  /** The form comes back with what was written in it. */
  isUnsaved?: boolean
  /** The page of the person the form was opened from, which lies under it. */
  origin: PersonOrigin
  /** Everybody in the archive. */
  persons: PersonChoice[]
  preset: EventPreset
  values: EventValues
}

/**
 * The form of an event over the page of a person (15d). It stays open after a save, so that a page of a
 * register can be copied one entry after another (15f).
 */
export function AddEventPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, eventTypes, isUnsaved } = handle.props
    const { origin, persons, preset, values } = handle.props
    const { id } = origin.profile.person
    const searchParams = {
      ...toSearchParams(origin.view),
      ...toPersonOriginParams(origin),
      ...toEventPresetParams(preset),
    }
    const isTypeKept = values.type !== ""
    const title = "Přidat událost"
    return (
      <PersonOriginPage
        dialog={
          <Dialog
            closeHref={hrefToPersonOrigin(origin, id)}
            isUnsaved={isUnsaved}
            lossNotice="Rozepsaná událost se neuloží."
            // The form of a relationship of the same person may come right after this one (15f).
            recordId={`event-of-${id}`}
          >
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <p>Stačí typ a jedna osoba.</p>
            </DialogHeader>
            <DialogForm
              action={routes.persons.createEvent.href(
                { personId: id },
                { searchParams }
              )}
              canRetry={canRetry}
              entryKey={preset.after ?? "first"}
              errors={errors[""]}
            >
              <DialogBody>
                <EventFields
                  errors={errors}
                  eventTypes={eventTypes}
                  focused={isUnsaved ? undefined : isTypeKept ? "date" : "type"}
                  persons={persons}
                  values={values}
                />
              </DialogBody>
              <DialogFooter
                closeLabel={preset.after === undefined ? "Zrušit" : "Zavřít"}
              >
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