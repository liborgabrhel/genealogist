import { type DateSpan } from "../utils/public/date-text.ts"
import { type PersonLife } from "./person-lives.server.ts"
import { type PersonRow } from "./tables.ts"

const { compare: compareTexts } = new Intl.Collator("cs")

type Name = Pick<PersonRow, "first_name" | "last_name">

/** By the last name and then the first, as Czech has them: _Hájek_ before _Chalupa_. */
export function compareNames(first: Name, second: Name): number {
  return (
    compareTexts(first.last_name, second.last_name) ||
    compareTexts(first.first_name ?? "", second.first_name ?? "")
  )
}

/** By the first name and then the last, for a family, where a last name only has the ending of a sex. */
export function compareFirstNames(first: Name, second: Name): number {
  return (
    compareTexts(first.first_name ?? "", second.first_name ?? "") ||
    compareTexts(first.last_name, second.last_name)
  )
}

const UNKNOWN: DateSpan = { start: { precision: "unknown" }, end: null }

/** The date to sort a person by, for `compareDateSpans()`. */
export function birthOf({ life }: { life: PersonLife }): DateSpan {
  return life.birth?.date ?? UNKNOWN
}