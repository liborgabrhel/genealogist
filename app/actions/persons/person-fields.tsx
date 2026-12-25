import { css, type Handle } from "remix/component"

import { type RecordedLifeEvents } from "../../data/life-events.server.ts"
import { FieldChoiceOption } from "../../ui/field-choice-option/component.tsx"
import { FieldChoice } from "../../ui/field-choice/component.tsx"
import { FieldGroupLabel } from "../../ui/field-group-label/component.tsx"
import { IconMan } from "../../ui/icon-man/component.tsx"
import { IconQuestion } from "../../ui/icon-question/component.tsx"
import { IconWoman } from "../../ui/icon-woman/component.tsx"
import { FieldColumns } from "../../ui/public/field-columns/component.tsx"
import { FieldInput } from "../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { LifeEventFields } from "./life-event-fields.tsx"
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
        <FieldColumns>
          <Field errors={errors["firstName"]}>
            <FieldLabel>Jméno</FieldLabel>
            <FieldInput {...control("firstName")} autofocus={isFocused} />
          </Field>
          <Field
            errors={errors["lastName"]}
            hint="Podle matriky, ne podle dnešního zápisu."
            isRequired
          >
            <FieldLabel>Příjmení</FieldLabel>
            <FieldInput {...control("lastName")} />
          </Field>
          <Field
            errors={errors["birthLastName"]}
            hint="Jen když se liší od současného."
          >
            <FieldLabel>Rodné příjmení</FieldLabel>
            <FieldInput {...control("birthLastName")} />
          </Field>
          <Field errors={errors["gender"]}>
            <FieldGroupLabel>Pohlaví</FieldGroupLabel>
            <FieldChoice {...control("gender")}>
              <FieldChoiceOption value="male">
                <IconMan />
                Muž
              </FieldChoiceOption>
              <FieldChoiceOption value="female">
                <IconWoman />
                Žena
              </FieldChoiceOption>
              <FieldChoiceOption value="">
                <IconQuestion />
                Neuvedeno
              </FieldChoiceOption>
            </FieldChoice>
          </Field>
        </FieldColumns>

        <FieldColumns>
          <LifeEventFields
            errors={errors}
            lifeEvent="birth"
            recorded={recorded.birth}
            values={values.birth}
          />
          <LifeEventFields
            errors={errors}
            isAlive={values.isAlive}
            lifeEvent="death"
            recorded={recorded.death}
            values={values.death}
          />
        </FieldColumns>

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