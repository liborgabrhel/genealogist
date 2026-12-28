import { css, type Handle } from "remix/component"

import { routes } from "../../routes.ts"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { FieldColumns } from "../../ui/public/field-columns/component.tsx"
import { FieldInput } from "../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { SuggestionField } from "../../ui/public/suggestion-field/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { type Suggestion } from "../../utils/public/suggestions.ts"
import { type EventValues } from "./event-form.ts"
import { type EventPreset, toEventPresetParams } from "./event-preset.ts"
import {
  hrefToPersonOrigin,
  type PersonOrigin,
  PersonOriginPage,
  toPersonOriginParams,
} from "./person-origin.tsx"
import { toSearchParams } from "./persons-view.ts"
import { EventDate } from "./public/event-date.tsx"
import { EventPersons } from "./public/event-persons.tsx"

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

const TYPE_WORDS = {
  menuLabel: "Nabídka typů událostí",
  newNote: "Nový typ se uloží spolu s událostí.",
  notFound: "Takový typ v archivu není.",
}

const personsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

const personsHeadStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "2px var(--space-4)",
  "& > h3": { font: "var(--type-name)" },
  "& > p": {
    margin: "0 0 0 auto",
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
  "@media (width < 48rem)": { "& > p": { marginLeft: 0 } },
})

/**
 * The form of an event over the page of a person (15d). It stays open after a save, so that a page of a
 * register can be copied one entry after another (15f).
 */
export function AddEventPage(handle: Handle<Props>) {
  const personsId = `event-persons-${handle.id}`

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
              errors={errors[""]}
            >
              <DialogBody entryKey={preset.after ?? "first"}>
                <FieldColumns>
                  <SuggestionField
                    defaultValue={values.type}
                    errors={errors["type"]}
                    isFocused={!isUnsaved && !isTypeKept}
                    isRequired
                    label="Typ události"
                    name="type"
                    values={eventTypes}
                    words={TYPE_WORDS}
                  />
                  <Field
                    errors={errors["name"]}
                    hint="Když název nevyplníš, archiv místo něj zobrazí typ události."
                  >
                    <FieldLabel>Název</FieldLabel>
                    <FieldInput name="name" defaultValue={values.name} />
                  </Field>
                  <EventDate
                    defaultValue={values.date}
                    errors={errors["date"]}
                    isFocused={!isUnsaved && isTypeKept}
                  />
                  <Field errors={errors["place"]}>
                    <FieldLabel>Místo</FieldLabel>
                    <FieldInput name="place" defaultValue={values.place} />
                  </Field>
                </FieldColumns>
                <div
                  aria-labelledby={personsId}
                  mix={personsStyle}
                  role="group"
                >
                  <div mix={personsHeadStyle}>
                    <h3 id={personsId}>Osoby</h3>
                    <p>Stačí vybrat jednu osobu v kterémkoli z obou polí.</p>
                  </div>
                  <EventPersons
                    defaultIds={{
                      owners: values.owners,
                      related: values.related,
                    }}
                    errors={{
                      owners: errors["owners"],
                      related: errors["related"],
                    }}
                    persons={persons}
                  />
                </div>
                <Field
                  errors={errors["note"]}
                  hint="Třeba odkud to víš nebo co je nejisté."
                >
                  <FieldLabel>Poznámka</FieldLabel>
                  <FieldTextArea name="note" defaultValue={values.note} />
                </Field>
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