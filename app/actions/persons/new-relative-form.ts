import { type NewPerson } from "../../data/persons.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { lifeEventFieldName } from "./life-event-form.ts"
import {
  parsePersonForm,
  type PersonValues,
  readPersonValues,
} from "./person-form.ts"

/** What the form of a relationship asks about somebody who is not in the archive yet. */
const FIELD_NAMES = [
  "firstName",
  "lastName",
  "birthLastName",
  "gender",
  "isAlive",
  lifeEventFieldName("birth", "date"),
  lifeEventFieldName("birth", "place"),
  lifeEventFieldName("death", "date"),
  lifeEventFieldName("death", "place"),
]

/** Reads the new person out of the form of a relationship, or what is wrong with them by field. */
export function parseNewRelative(formData: FormData): {
  errors: FieldErrors
  person?: NewPerson
} {
  return parsePersonForm(pickFields(formData))
}

export function readNewRelativeValues(formData: FormData): PersonValues {
  return readPersonValues(pickFields(formData))
}

/** The rest belongs to the relationship, whose note has the name the note of a person has. */
function pickFields(formData: FormData): FormData {
  const picked = new FormData()
  for (const name of FIELD_NAMES) {
    for (const value of formData.getAll(name)) picked.append(name, value)
  }
  return picked
}