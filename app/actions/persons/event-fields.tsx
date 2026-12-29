import { css, type Handle } from "remix/component"

import { FieldColumns } from "../../ui/public/field-columns/component.tsx"
import { FieldInput } from "../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { SuggestionField } from "../../ui/public/suggestion-field/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { type Suggestion } from "../../utils/public/suggestions.ts"
import { type EventValues } from "./event-form.ts"
import { EventDate } from "./public/event-date.tsx"
import { EventPersons } from "./public/event-persons.tsx"

type Props = {
  errors: FieldErrors
  /** What is offered as the type. */
  eventTypes: Suggestion[]
  /** The question the form opens on. */
  focused?: "type" | "date"
  /** The archive has the event with several persons, and the form changes it for all of them. */
  isShared?: boolean
  /** Everybody in the archive. */
  persons: PersonChoice[]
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
  "[data-form-beside] &": { "& > p": { marginLeft: 0 } },
})

const sharedStyle = css({
  margin: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
})

const textsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

/** What is asked of an event, a new one or one that is being corrected (15d). */
export function EventFields(handle: Handle<Props>) {
  const personsId = `event-persons-${handle.id}`

  return () => {
    const { errors, eventTypes, focused, isShared } = handle.props
    const { persons, values } = handle.props
    const { placements = {} } = values
    return (
      <>
        <FieldColumns>
          <SuggestionField
            defaultValue={values.type}
            errors={errors["type"]}
            isFocused={focused === "type"}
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
            isFocused={focused === "date"}
          />
          <Field errors={errors["place"]}>
            <FieldLabel>Místo</FieldLabel>
            <FieldInput name="place" defaultValue={values.place} />
          </Field>
        </FieldColumns>
        <div aria-labelledby={personsId} mix={personsStyle} role="group">
          <div mix={personsHeadStyle}>
            <h3 id={personsId}>Osoby</h3>
            <p>
              {Object.keys(placements).length === 0
                ? "Stačí vybrat jednu osobu v kterémkoli z obou polí."
                : "Stačí jedna osoba, i bez zařazení."}
            </p>
          </div>
          {isShared && (
            <p mix={sharedStyle}>
              Změna se projeví na časové ose všech připojených osob.
            </p>
          )}
          <EventPersons
            defaultIds={{ owners: values.owners, related: values.related }}
            defaultPlacements={placements}
            errors={errors}
            persons={persons}
          />
        </div>
        <div mix={textsStyle}>
          {values.description !== undefined && (
            <Field
              errors={errors["description"]}
              hint="Když popis smažeš a změny uložíš, pole se příště nezobrazí. U nových událostí se popis nevyplňuje."
            >
              <FieldLabel>Popis</FieldLabel>
              <FieldTextArea
                name="description"
                defaultValue={values.description}
              />
            </Field>
          )}
          <Field
            errors={errors["note"]}
            hint="Třeba odkud to víš nebo co je nejisté."
          >
            <FieldLabel>Poznámka</FieldLabel>
            <FieldTextArea name="note" defaultValue={values.note} />
          </Field>
        </div>
      </>
    )
  }
}