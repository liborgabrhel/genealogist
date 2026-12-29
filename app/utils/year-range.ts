import { type DateDescription, describeDate } from "./describe-date.ts"
import {
  type DateSpan,
  keepTogether,
  type PartialDate,
  writePartialDate,
} from "./public/date-text.ts"

type YearDate = Extract<
  PartialDate,
  { precision: "year" | "around" | "unknown" }
> & { year: number }

/** What says more about a year goes first. */
const RANKS = { year: 0, around: 1, unknown: 2 }

/**
 * The first and the last year of all the dates, one alone when they are the same, or `null` when none
 * has a year. A year is an estimate only when no date in it is known better.
 */
export function findYearRange(dates: DateSpan[]): DateSpan | null {
  const [first, ...others] = dates.flatMap(({ end, start }) =>
    [start, end].flatMap((date) => {
      const year = toYearDate(date)
      return year === undefined ? [] : [year]
    })
  )
  if (first === undefined) return null

  let start = first
  let end = first
  for (const date of others) {
    const isKnownBetter = (edge: YearDate) =>
      date.year === edge.year && RANKS[date.precision] < RANKS[edge.precision]
    if (date.year < start.year || isKnownBetter(start)) start = date
    if (date.year > end.year || isKnownBetter(end)) end = date
  }
  return { start, end: start.year === end.year ? null : end }
}

/** Writes the range, _1849–2024_, with spaces around the dash once a year is not certain (15t). */
export function describeYearRange(range: DateSpan): DateDescription {
  const { end, start } = range
  const { spoken, text } = describeDate(range)
  if (end === null) return { spoken, text }
  const isCertain = start.precision === "year" && end.precision === "year"
  return {
    spoken,
    text: isCertain
      ? text
      : [start, end]
          .map((date) => keepTogether(writePartialDate(date)))
          .join("\u00A0– "),
  }
}

function toYearDate(date: PartialDate | null): YearDate | undefined {
  if (date?.year === undefined) return undefined
  const { precision, year } = date
  return {
    precision:
      precision === "day" || precision === "month" ? "year" : precision,
    year,
  }
}