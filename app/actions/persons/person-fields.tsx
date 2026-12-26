import { css, type Handle } from "remix/component"

import { type RecordedLifeEvents } from "../../data/life-events.server.ts"
import { FieldColumns } from "../../ui/public/field-columns/component.tsx"
import { FieldInput } from "../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { CorePersonFields } from "./core-person-fields.tsx"
import { type PersonValues } from "./person-form.ts"

type Props = {
  errors: FieldErrors
  /** Takes the focus to the first name when the form opens. */
  isFocused?: boolean
  recorded: RecordedLifeEvents
  values: PersonValues
}

type TextField = {
  [Name in keyof PersonValues]: PersonValues[Name] extends string ? Name : never
}[keyof PersonValues]

const restStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

/** The parts of the form of a person that a new one and one in the archive have alike (12b). */
export function PersonFields(handle: Handle<Props>) {
  return () => {
    const { errors, isFocused, recorded, values } = handle.props
    const control = (name: TextField) => ({ name, defaultValue: values[name] })

    return (
      <>
        <CorePersonFields
          errors={errors}
          isFocused={isFocused}
          recorded={recorded}
          values={values}
        />

        <div mix={restStyle}>
          <FieldColumns count={3}>
            <Field errors={errors["nationality"]}>
              <FieldLabel>Národnost</FieldLabel>
              <FieldInput {...control("nationality")} />
            </Field>
            <Field errors={errors["ethnicity"]}>
              <FieldLabel>Etnická příslušnost</FieldLabel>
              <FieldInput {...control("ethnicity")} />
            </Field>
            <Field errors={errors["religiousAffiliation"]}>
              <FieldLabel>Vyznání</FieldLabel>
              <FieldInput {...control("religiousAffiliation")} />
            </Field>
          </FieldColumns>
          <Field errors={errors["note"]}>
            <FieldLabel>Poznámka</FieldLabel>
            <FieldTextArea {...control("note")} />
          </Field>
        </div>
      </>
    )
  }
}