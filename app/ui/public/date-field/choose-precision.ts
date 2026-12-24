import {
  changePrecision,
  type DatePrecision,
  keepTogether,
  type PartialDate,
  readDateSpan,
  splitSides,
  writeDateSpan,
  writePartialDate,
} from "../../../utils/public/date-text.ts"

/** Whether a precision holds for the whole text, or only for one side of a span. */
export type Pressed = "true" | "mixed" | "false"

export function isPressed(text: string, precision: DatePrecision): Pressed {
  const span = text.trim() === "" ? undefined : readDateSpan(text)
  if (span === undefined) return "false"

  const { start, end } = span
  // `?` says nothing about how exact the other side is.
  const sides =
    end === null ? [start] : [start, end].filter((side) => side.year)
  const matching = sides.filter((side) => side.precision === precision)
  if (matching.length === 0) return "false"
  return matching.length === sides.length ? "true" : "mixed"
}

/** What a press of a precision does to the field: it writes a text, or asks for what is missing. */
export type Choice =
  | { text: string }
  | {
      /** `undefined` at a text that cannot be read, which its own sentence says. */
      question?: string
      /** What to select, so the person can write it at once. */
      selection: [from: number, to: number]
    }

/**
 * Chooses a precision for both sides at once. Nothing is made up and nothing a person wrote is lost:
 * a side whose text does not say enough stays as it is.
 *
 * @param typed The text as the person last wrote it, which may know more than the one in the field:
 *   _jen rok_ and then _celé datum_ gives the day back.
 */
export function choosePrecision(
  typed: string,
  text: string,
  precision: DatePrecision
): Choice | undefined {
  if (isPressed(text, precision) === "true") return undefined
  if (text.trim() === "") {
    if (precision === "unknown") return { text: "neznámé" }
    return { question: EMPTY_QUESTIONS[precision], selection: [0, text.length] }
  }
  const span = readDateSpan(text)
  if (span === undefined) return { selection: [0, text.length] }

  const known = readDateSpan(typed) ?? span
  const choose = (date: PartialDate, current: PartialDate) =>
    changePrecision(date, precision) ?? current
  const chosen = writeDateSpan({
    start: choose(known.start, span.start),
    end: span.end && choose(known.end ?? span.end, span.end),
  })
  if (chosen !== writeDateSpan(span)) return { text: chosen }

  const isStart =
    span.end === null ||
    (span.start.year !== undefined &&
      changePrecision(span.start, precision) === undefined)
  const date = isStart ? span.start : span.end!
  const question = ask(date, precision, span.end !== null && !isStart)
  return {
    question:
      span.end === null
        ? question
        : `U ${isStart ? "začátku" : "konce"} ${question[0]!.toLowerCase()}${question.slice(1)}`,
    selection: select(text, isStart ? 0 : 1, date),
  }
}

const EMPTY_QUESTIONS = {
  day: `Napiš den, měsíc a rok, třeba ${keepTogether("12. 5. 1923")}.`,
  month: `Napiš měsíc a rok, třeba ${keepTogether("9. 1940")}.`,
  year: "Napiš rok, třeba 1931.",
  around: `Napiš okolo a rok, třeba ${keepTogether("okolo 1868")}.`,
}

function ask(
  date: PartialDate,
  precision: DatePrecision,
  isEnd: boolean
): string {
  const year = date.year ?? 1931
  const month = "month" in date ? date.month : isEnd ? 6 : 9
  const example = keepTogether(
    writePartialDate(
      precision === "day"
        ? {
            precision: "day",
            day: 12,
            month: date.precision === "month" ? month : isEnd ? 6 : 5,
            year,
          }
        : precision === "month"
          ? { precision: "month", month, year }
          : { precision: "year", year }
    )
  )

  if (date.year === undefined) {
    const [missing, it] =
      precision === "day"
        ? ["den, měsíc a rok", "je"]
        : precision === "month"
          ? ["měsíc a rok", "je"]
          : ["rok", "ho"]
    return `Chybí ${missing}. Napiš ${it} místo slova, třeba ${example}.`
  }
  if (date.precision === "month") {
    return `Chybí den. Napiš ho před měsíc, třeba ${example}.`
  }
  const [missing, it] =
    precision === "day" ? ["den a měsíc", "je"] : ["měsíc", "ho"]
  // Before `okolo 1931` or `1931?` a month would make no date, so the year is written with it.
  const place = date.precision === "year" ? "před rok" : "i s rokem"
  return `Chybí ${missing}. Napiš ${it} ${place}, třeba ${example}.`
}

/** The place before the date when the rest can be written there, or the whole date. */
function select(
  text: string,
  side: 0 | 1,
  date: PartialDate
): [from: number, to: number] {
  const sides = splitSides(text)
  const written = sides[side]!
  const from =
    (side === 0 ? 0 : sides[0]!.length + 1) +
    (written.length - written.trimStart().length)
  const isContinued = date.precision === "year" || date.precision === "month"
  return [from, isContinued ? from : from + written.trim().length]
}