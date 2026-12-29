import { type DateSpan, type PartialDate } from "./public/date-text.ts"

/*
 * Counting with dates that are not whole: whether they can be true, their order and an age. Dates
 * are read and written in `public/date-text.ts`.
 */

/** Whether the calendar has the date: 31 February can be written, but never was. */
export function isInCalendar(date: PartialDate): boolean {
  if (date.precision !== "day") return true
  try {
    toDay(date)
    return true
  } catch {
    return false
  }
}

/** Whether the end is certain to come before the start, which an estimate never is. */
export function isReversed({ start, end }: DateSpan): boolean {
  if (end === null || isEstimate(start) || isEstimate(end)) return false
  return isBefore(end, start)
}

/** Whether a death is certain to come before the birth. Of a death written as a span, all of it. */
export function isDeathBeforeBirth(birth: DateSpan, death: DateSpan): boolean {
  return isReversed({ start: birth.start, end: death.end ?? death.start })
}

/** Whether at least one side has a year, though it may be only an estimate. */
export function hasYear({ end, start }: DateSpan): boolean {
  return start.year !== undefined || end?.year !== undefined
}

/** Whether no side of it is known, though there may be an estimate: `1938?` and `?–?` too. */
export function isDateUnknown({ end, start }: DateSpan): boolean {
  return (
    start.precision === "unknown" &&
    (end === null || end.precision === "unknown")
  )
}

/**
 * Sorts by the start: in one year the days and months first, a month at its beginning, then the year
 * alone, `okolo` and an estimate (15b). What has no year at all goes last.
 */
export function compareDateSpans(first: DateSpan, second: DateSpan): number {
  const firstKey = toSortKey(first)
  const secondKey = toSortKey(second)
  for (const [index, part] of firstKey.entries()) {
    if (part !== secondKey[index]) return part < secondKey[index]! ? -1 : 1
  }
  return 0
}

const RANKS = { day: 0, month: 0, year: 1, around: 2, unknown: 3 }

function toSortKey({ start, end }: DateSpan): number[] {
  const date = start.year === undefined && end !== null ? end : start
  return [
    date.year ?? Infinity,
    RANKS[date.precision],
    "month" in date ? date.month : 0,
    "day" in date ? date.day : 0,
  ]
}

/**
 * How old somebody was, _19 let_ or _6–14 let_, with a tilde at an estimate, and _od 6 let_ when the
 * end is not known (15b). A date that is not whole counts as if the birthday had passed, unless what
 * is known says otherwise. `undefined` when a year is missing or the date comes before the birth.
 */
export function writeAge(
  birth: PartialDate,
  { start, end }: DateSpan
): string | undefined {
  const ages: { count: number; text: string }[] = []
  for (const date of [start, end]) {
    if (date === null || date.year === undefined) continue
    const count = countYears(birth, date)
    if (count === undefined) return undefined
    const isEstimated = isEstimate(birth) || isEstimate(date)
    ages.push({ count, text: `${isEstimated ? "~" : ""}${count}` })
  }
  // An estimated end may come before the start.
  const [first, last] = ages.toSorted((one, other) => one.count - other.count)
  if (first === undefined) return undefined

  if (last === undefined) {
    if (end === null) return `${first.text} ${nameYears(first.count)}`
    const side = start.year === undefined ? "do" : "od"
    return `${side} ${first.text} ${first.count === 1 ? "roku" : "let"}`
  }
  if (first.count === last.count) {
    const { text } =
      first.text === last.text ? first : { text: `~${first.count}` }
    return `${text} ${nameYears(first.count)}`
  }
  return `${first.text}–${last.text} ${nameYears(last.count)}`
}

/**
 * How old somebody was when something happened, while they lived: nothing after their death has an age,
 * and what lasted past it only the one at its start.
 */
export function writeAgeInLife(
  life: { birth: DateSpan | null; death: DateSpan | null },
  { start, end }: DateSpan
): string | undefined {
  if (life.birth === null) return undefined
  const last = life.death && (life.death.end ?? life.death.start)
  const isOver = (date: PartialDate) => last !== null && isBefore(last, date)
  if (isOver(start)) return undefined
  return writeAge(life.birth.start, {
    start,
    end: end !== null && isOver(end) ? { precision: "unknown" } : end,
  })
}

function countYears(birth: PartialDate, date: PartialDate): number | undefined {
  if (birth.year === undefined || date.year === undefined) return undefined
  if (isBefore(date, birth)) return undefined

  const options = { largestUnit: "years" } as const
  if (birth.precision === "day" && date.precision === "day") {
    return toDay(birth).until(toDay(date), options).years
  }
  if ("month" in birth && "month" in date) {
    return toMonth(birth).until(toMonth(date), options).years
  }
  return date.year - birth.year
}

/** Whether the first date comes before the second, as far as both are known. */
function isBefore(first: PartialDate, second: PartialDate): boolean {
  if (first.year === undefined || second.year === undefined) return false
  if (first.precision === "day" && second.precision === "day") {
    return Temporal.PlainDate.compare(toDay(first), toDay(second)) < 0
  }
  if ("month" in first && "month" in second) {
    return Temporal.PlainYearMonth.compare(toMonth(first), toMonth(second)) < 0
  }
  return first.year < second.year
}

function isEstimate(date: PartialDate): boolean {
  return date.precision === "around" || date.precision === "unknown"
}

function toDay(date: Extract<PartialDate, { day: number }>) {
  const { day, month, year } = date
  return Temporal.PlainDate.from({ day, month, year }, { overflow: "reject" })
}

function toMonth({ month, year }: { month: number; year: number }) {
  return Temporal.PlainYearMonth.from({ month, year })
}

function nameYears(count: number): string {
  if (count === 1) return "rok"
  return count >= 2 && count <= 4 ? "roky" : "let"
}