import { type Handle } from "remix/component"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import { hiddenTextStyle } from "../hidden-text-style.ts"
import { PersonAbsence } from "../person-absence/component.tsx"

type Props = {
  person: PersonChoice
  /** Why they are no longer offered. */
  sentence: string
}

/** Who was chosen until another answer of the form left them out, in the place they had (14g). */
export function ReleasedPerson(handle: Handle<Props>) {
  return () => {
    const { person, sentence } = handle.props
    const { firstName, lastName, role, years } = person
    return (
      <PersonAbsence>
        <strong>
          Odebráno: {writePersonName(firstName, lastName, role ?? undefined)},{" "}
          <span aria-hidden="true">{years.text}</span>
          <span mix={hiddenTextStyle}>{years.spoken}</span>
        </strong>
        {sentence}
      </PersonAbsence>
    )
  }
}