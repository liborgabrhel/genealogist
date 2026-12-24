import { createSchema, fail } from "remix/data-schema"

import { isInCalendar, isReversed } from "./partial-date.ts"
import {
  type DateSpan,
  keepTogether,
  readDateNumbers,
  readDateSpan,
  splitSides,
  writePartialDate,
} from "./public/date-text.ts"

/** The date of a `DateField`. An empty one is unknown. */
export const dateSpan = createSchema<unknown, DateSpan>((value, context) => {
  const text = typeof value === "string" ? value : ""
  const calendarFault = splitSides(text).map(findCalendarFault).find(Boolean)
  if (calendarFault) return fail(calendarFault, context.path)

  const span = readDateSpan(text)
  if (span === undefined) {
    const shapes = ["12. 5. 1923", "9. 1940", "1931"].map(keepTogether)
    return fail(
      `Tohle datum nejde přečíst. Zkus třeba ${shapes.join(", ")} nebo 1940–1948.`,
      context.path
    )
  }
  if (isReversed(span)) {
    return fail(
      "Konec je před začátkem. Napiš nejdřív začátek, potom konec, třeba 1940–1948.",
      context.path
    )
  }
  return { value: span }
})

/** What is wrong with a date that is written well but was never in the calendar. */
function findCalendarFault(text: string): string | undefined {
  const { day, month, year } = readDateNumbers(text) ?? {}
  if (year === undefined || month === undefined) return undefined

  if (month < 1 || month > 12) {
    const written = writePartialDate({ precision: "month", month, year })
    return `Měsíc ${keepTogether(written)} neexistuje. Oprav ho, nebo napiš jen rok.`
  }
  if (day === undefined) return undefined
  const date = { precision: "day", day, month, year } as const
  if (isInCalendar(date)) return undefined
  return `Den ${keepTogether(writePartialDate(date))} neexistuje. Oprav ho, nebo napiš jen měsíc a rok.`
}