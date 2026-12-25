/*
 * A date as a person writes it, which is often less than a day: `12. 5. 1923`, `9. 1940`, `1931`,
 * `okolo 1868`, or `1938?` for a date nobody knows and a year that is only an estimate (15b). What is
 * written here can be read here.
 *
 * The browser loads this file, so there is no `Temporal` in it: Safari has it since 27.3 only.
 * Whether a day exists is the server's to say (`app/utils/partial-date.ts`).
 */

export const DATE_PRECISIONS = [
  "day",
  "month",
  "year",
  "around",
  "unknown",
] as const

export type DatePrecision = (typeof DATE_PRECISIONS)[number]

/** What is known of a date. The year of an `unknown` one is an estimate that only sorts it. */
export type PartialDate =
  | { precision: "day"; year: number; month: number; day: number }
  | { precision: "month"; year: number; month: number }
  | { precision: "year" | "around"; year: number }
  | { precision: "unknown"; year?: number }

/** When something happened: at one date, or from one to another. */
export type DateSpan = {
  start: PartialDate
  /** `null` when it has no end; an end nobody knows is an `unknown` date. */
  end: PartialDate | null
}

/** What a field that takes one date says to a span, before it is sent and after (15c). */
export const SPAN_REFUSAL =
  "Rozmezí se tu nedá uložit. Napiš jedno datum, nebo pole nech prázdné."

/** Reads one date. An empty text is an unknown one; `undefined` is a text that says no date. */
export function readPartialDate(text: string): PartialDate | undefined {
  const trimmed = text.trim()
  if (/^(\??|(datum\s+)?neznámé)$/i.test(trimmed)) {
    return { precision: "unknown" }
  }

  const numbers = readDateNumbers(trimmed)
  if (numbers) {
    const { day, month, year } = numbers
    if (month === undefined) return { precision: "year", year }
    if (month < 1 || month > 12) return undefined
    if (day === undefined) return { precision: "month", year, month }
    if (day < 1 || day > 31) return undefined
    return { precision: "day", year, month, day }
  }

  const [, around] =
    /^(?:okolo|kolem|asi|cca)\s+(?:roku\s+)?([1-9]\d{3})$/i.exec(trimmed) ?? []
  if (around !== undefined) return { precision: "around", year: Number(around) }

  const [, estimate] = /^([1-9]\d{3})\s*\?$/.exec(trimmed) ?? []
  if (estimate !== undefined) {
    return { precision: "unknown", year: Number(estimate) }
  }
  return undefined
}

/** The numbers of a date as they stand in the text, even where no calendar has them: `13. 1940`. */
export function readDateNumbers(
  text: string
): { day?: number; month?: number; year: number } | undefined {
  const [, day, month, year] =
    /^(?:(?:(\d{1,2})\s*[./]\s*)?(\d{1,2})\s*[./]\s*)?([1-9]\d{3})$/.exec(
      text.trim()
    ) ?? []
  if (year === undefined) return undefined
  return {
    day: day === undefined ? undefined : Number(day),
    month: month === undefined ? undefined : Number(month),
    year: Number(year),
  }
}

/** The texts of the dates on both sides of a dash, or the one there is. */
export function splitSides(text: string): string[] {
  return text.split(/[–—-]/)
}

/** Reads a date or a span of two, `1940–1948`, each with a precision of its own. */
export function readDateSpan(text: string): DateSpan | undefined {
  const sides = splitSides(text)
  if (sides.length === 1) {
    const start = readPartialDate(text)
    return start && { start, end: null }
  }
  if (sides.length > 2 || sides.some((side) => side.trim() === "")) {
    return undefined
  }

  const [start, end] = sides.map(readPartialDate)
  if (start === undefined || end === undefined) return undefined
  // Between two dates nobody knows there is nothing to write down.
  if (start.year === undefined && end.year === undefined) return undefined
  return { start, end }
}

export function writePartialDate(date: PartialDate): string {
  switch (date.precision) {
    case "day":
      return `${date.day}. ${date.month}. ${date.year}`
    case "month":
      return `${date.month}. ${date.year}`
    case "year":
      return String(date.year)
    case "around":
      return `okolo ${date.year}`
    case "unknown":
      return date.year === undefined ? "datum neznámé" : `${date.year}?`
  }
}

export function writeDateSpan({ start, end }: DateSpan): string {
  if (end === null) return writePartialDate(start)
  const [from, to] = [start, end].map((date) =>
    date.year === undefined ? "?" : writePartialDate(date)
  ) as [string, string]
  // The spaces keep `9. 1940 – 6. 1948` from reading as `1940–6`.
  return /\s/.test(from + to) ? `${from} – ${to}` : `${from}–${to}`
}

/** Keeps a date on one line of a sentence. */
export function keepTogether(text: string): string {
  return text.replaceAll(" ", "\u00A0")
}

/** The date with only as much of it as the precision says, or `undefined` when it says less. */
export function changePrecision(
  date: PartialDate,
  precision: DatePrecision
): PartialDate | undefined {
  const { year } = date
  if (precision === "unknown") return { precision, year }
  if (year === undefined) return undefined
  if (precision === "year" || precision === "around") return { precision, year }

  if (date.precision !== "day" && date.precision !== "month") return undefined
  const { month } = date
  if (precision === "month") return { precision, year, month }
  return date.precision === "day" ? date : undefined
}