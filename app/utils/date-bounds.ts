import { type DateSpan, type PartialDate } from "./public/date-text.ts"

/** The first and the last day a date can mean: `1902` is all of that year, `9. 1940` all of the month. */
export type DateBounds = { first: Temporal.PlainDate; last: Temporal.PlainDate }

/**
 * Between which days something is certain to have happened. `undefined` when nobody can say: an
 * estimate, `okolo` and a missing date have no such days, and neither has a span with one of them.
 */
export function findBounds({ end, start }: DateSpan): DateBounds | undefined {
  const from = findDays(start)
  const to = end === null ? from : findDays(end)
  if (from === undefined || to === undefined) return undefined
  if (Temporal.PlainDate.compare(from.first, to.last) > 0) return undefined
  return { first: from.first, last: to.last }
}

/** Whether the first is over before the second can begin. */
export function isSurelyBefore(first: DateBounds, second: DateBounds): boolean {
  return Temporal.PlainDate.compare(first.last, second.first) < 0
}

/** The lowest and the highest age somebody can have had, in whole years. */
export function findAgeRange(
  birth: DateBounds,
  date: DateBounds
): { lowest: number; highest: number } {
  const options = { largestUnit: "years" } as const
  return {
    lowest: Math.max(0, birth.last.until(date.first, options).years),
    highest: Math.max(0, birth.first.until(date.last, options).years),
  }
}

function findDays(date: PartialDate): DateBounds | undefined {
  if (date.precision === "around" || date.precision === "unknown") {
    return undefined
  }
  const first = Temporal.PlainDate.from({
    year: date.year,
    month: "month" in date ? date.month : 1,
    day: "day" in date ? date.day : 1,
  })
  if (date.precision === "day") return { first, last: first }
  const length = date.precision === "month" ? { months: 1 } : { years: 1 }
  return { first, last: first.add(length).subtract({ days: 1 }) }
}