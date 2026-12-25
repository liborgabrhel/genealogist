import { writeCount } from "../../../utils/public/count-text.ts"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"

/** The children the archive knows of. When it has none, it cannot say there were none (12t). */
export function writeChildren({ childCount }: PersonChoice): string | null {
  if (childCount === 0) return null
  return writeCount(childCount, ["dítě", "děti", "dětí"])
}

export function writeBirthPlace({ birthPlace }: PersonChoice): string {
  return birthPlace ?? "místo neuvedeno"
}

/** A person as one text, for an `<option>`: _Josef Novotný (1902–1978, Kutná Hora, 8 dětí)_. */
export function writeOption(person: PersonChoice): string {
  const { birthLastName, firstName, lastName, role, years } = person
  const details = [
    role,
    birthLastName === null ? null : `roz. ${birthLastName}`,
    years.text,
    writeBirthPlace(person),
    writeChildren(person),
  ]
  return `${writePersonName(firstName, lastName)} (${details.filter((detail) => detail !== null).join(", ")})`
}

/** Who a person is for a screen reader, short of the row: the years tell them from a namesake. */
export function speakPerson(person: PersonChoice): string {
  const { firstName, lastName, role, years } = person
  return `${writePersonName(firstName, lastName, role ?? undefined)}, ${years.spoken}`
}