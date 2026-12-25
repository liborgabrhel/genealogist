import {
  keepTogether,
  type PartialDate,
  readDateSpan,
  SPAN_REFUSAL,
} from "../../../utils/public/date-text.ts"

/** How the archive read the text of a date, a line for each side of a span. */
export type DateDescription = {
  lines: string[]
  /** Something stays unknown, or the text cannot be read. */
  isWarning: boolean
}

/* As a date says it, _12. května_, and as it stands alone, _květen 1923_. */
const MONTHS = [
  ["ledna", "leden"],
  ["února", "únor"],
  ["března", "březen"],
  ["dubna", "duben"],
  ["května", "květen"],
  ["června", "červen"],
  ["července", "červenec"],
  ["srpna", "srpen"],
  ["září", "září"],
  ["října", "říjen"],
  ["listopadu", "listopad"],
  ["prosince", "prosinec"],
] as const

const UNFINISHED = "Zatím se to nedá přečíst jako datum."

/**
 * The sentence under a date field (15c). It says what was read and never that it will be saved,
 * because the browser does not know whether the day exists. The months are taken by their number for
 * the same reason: a date object would turn 31 February into March.
 *
 * @param isLeft Whether the person has finished: until then a text that makes no date yet is only
 *   half written.
 * @param isSingle Whether the field takes one date only.
 */
export function describeDate(
  text: string,
  isLeft: boolean,
  isSingle = false
): DateDescription {
  if (text.trim() === "") {
    return calm("Datum není povinné. Prázdné pole se uloží jako neznámé.")
  }
  const span = readDateSpan(text)
  if (span === undefined) {
    return isLeft
      ? warn("Jako datum se to nedá přečíst. Oprav to, nebo text smaž.")
      : calm(UNFINISHED)
  }

  const { start, end } = span
  if (end === null) return describeOne(start)
  if (isSingle) {
    return isLeft ? warn(SPAN_REFUSAL) : calm(UNFINISHED)
  }
  return {
    lines: [`Začátek: ${nameSide(start)}`, `Konec: ${nameSide(end)}`],
    isWarning: [start, end].some(({ precision }) => precision === "unknown"),
  }
}

function describeOne(date: PartialDate): DateDescription {
  switch (date.precision) {
    case "day":
      return calm(`Celé datum: ${nameSide(date)}.`)
    case "month":
      return calm(`Měsíc a rok: ${nameSide(date)}. Den zůstane nevyplněný.`)
    case "year":
      return calm(
        `Jen rok ${date.year}. Archiv si ${keepTogether("1. leden")} nevymyslí.`
      )
    case "around":
      return calm(`Okolo roku ${date.year}. Rok je jen přibližný.`)
    case "unknown":
      return warn(
        date.year === undefined
          ? "Neznámé datum. Bez odhadu se zařadí až na konec."
          : `Neznámé datum. Rok ${date.year} je jen odhad kvůli řazení.`
      )
  }
}

function nameSide(date: PartialDate): string {
  switch (date.precision) {
    case "day":
      return keepTogether(
        `${date.day}. ${MONTHS[date.month - 1]![0]} ${date.year}`
      )
    case "month":
      return keepTogether(`${MONTHS[date.month - 1]![1]} ${date.year}`)
    case "year":
      return keepTogether(`rok ${date.year}`)
    case "around":
      return keepTogether(`okolo roku ${date.year}`)
    case "unknown":
      return date.year === undefined ? "neznámý" : `neznámý, odhad ${date.year}`
  }
}

function calm(sentence: string): DateDescription {
  return { lines: [sentence], isWarning: false }
}

function warn(sentence: string): DateDescription {
  return { lines: [sentence], isWarning: true }
}