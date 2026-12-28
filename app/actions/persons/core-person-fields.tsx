import { type Handle } from "remix/component"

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
import { Field } from "../../ui/public/field/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { LifeEventFields } from "./life-event-fields.tsx"
import { type PersonValues } from "./person-form.ts"

type Props = {
  errors: FieldErrors
  /** All before the first name in the dialog is answered, so `DialogGuard` gives it the focus. */
  isFirstQuestion?: boolean
  /** Takes the focus to the first name when the form opens. */
  isFocused?: boolean
  /**
   * Another answer of the form can put them out of sight, where a required field would stop the form
   * without a word. Whoever hides them makes the last name required while they are seen.
   */
  isHideable?: boolean
  /** What the archive has of a person who is in it. */
  recorded?: RecordedLifeEvents
  values: PersonValues
}

const LAST_NAME_HINT = "Podle matriky, ne podle dnešního zápisu."

/** Who somebody is: the names, the sex, the birth and the death (12b), here or in another form (14o). */
export function CorePersonFields(handle: Handle<Props>) {
  return () => {
    const { errors, isFirstQuestion, isFocused } = handle.props
    const { isHideable = false, values } = handle.props
    const { birth = null, death = null } = handle.props.recorded ?? {}
    return (
      <>
        <FieldColumns>
          <Field errors={errors["firstName"]}>
            <FieldLabel>Jméno</FieldLabel>
            <FieldInput
              name="firstName"
              autofocus={isFocused}
              data-first-question={isFirstQuestion ? "" : undefined}
              defaultValue={values.firstName}
            />
          </Field>
          <Field
            errors={errors["lastName"]}
            hint={isHideable ? `Povinné. ${LAST_NAME_HINT}` : LAST_NAME_HINT}
            isRequired={!isHideable}
          >
            <FieldLabel>Příjmení</FieldLabel>
            <FieldInput name="lastName" defaultValue={values.lastName} />
          </Field>
          <Field
            errors={errors["birthLastName"]}
            hint="Jen když se liší od současného."
          >
            <FieldLabel>Rodné příjmení</FieldLabel>
            <FieldInput
              name="birthLastName"
              defaultValue={values.birthLastName}
            />
          </Field>
          <Field errors={errors["gender"]}>
            <FieldGroupLabel>Pohlaví</FieldGroupLabel>
            <FieldChoice name="gender" defaultValue={values.gender}>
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
            recorded={birth}
            values={values.birth}
          />
          <LifeEventFields
            errors={errors}
            isAlive={values.isAlive}
            lifeEvent="death"
            recorded={death}
            values={values.death}
          />
        </FieldColumns>
      </>
    )
  }
}