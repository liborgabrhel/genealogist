import { type DateSpan, readDateSpan } from "../../../utils/public/date-text.ts"
import { writeLifeYears } from "../../../utils/public/life-years.ts"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"

/** What the fields of a new person hold, of all that the preview of the relationship says. */
export type TypedPerson = {
  birth: { date: string }
  death: { date: string }
  firstName: string
  gender: string
  isAlive: boolean
  lastName: string
}

/** What the preview of a relationship says of either side. */
export type PreviewedPerson = Pick<
  PersonChoice,
  "firstName" | "gender" | "lastName" | "years"
>

/** Of somebody in the archive no more than that, because an island carries all it is given to the browser. */
export const toPreviewed = (
  choice: PersonChoice
): PreviewedPerson & { id: string } => ({
  id: choice.id,
  firstName: choice.firstName,
  gender: choice.gender,
  lastName: choice.lastName,
  years: choice.years,
})

export function readTypedPerson(formData: FormData): TypedPerson {
  const read = (name: string) => String(formData.get(name) ?? "")
  return {
    birth: { date: read("birth.date") },
    death: { date: read("death.date") },
    firstName: read("firstName"),
    gender: read("gender"),
    isAlive: formData.has("isAlive"),
    lastName: read("lastName"),
  }
}

/** The new person as the archive will have them. Until it is typed, the last name is empty. */
export function describeTypedPerson(typed: TypedPerson): PreviewedPerson {
  const { birth, death, firstName, gender, isAlive, lastName } = typed
  return {
    firstName: firstName.trim() || null,
    gender: gender === "male" || gender === "female" ? gender : null,
    lastName: lastName.trim(),
    years: writeLifeYears({
      birth: readEvent(birth.date),
      death: readEvent(death.date),
      state: { kind: isAlive ? "living" : "deceased" },
    }),
  }
}

/** A span is refused when the form is saved, so it says no years either. */
function readEvent(text: string): { date: DateSpan } | null {
  const date = readDateSpan(text.trim())
  return date?.end === null ? { date } : null
}