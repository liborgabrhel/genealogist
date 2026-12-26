import {
  type DateSpan,
  keepTogether,
  type PartialDate,
  writePartialDate,
} from "./date-text.ts"

export type LifeYears = {
  /** _1934–2019_, _okolo 1868 – 1931_ or _1939–?_. It breaks after the dash and after _až_. */
  text: string
  /** The same for a screen reader, which would skip the dash and the question mark. */
  spoken: string
  /** A year is missing, or only estimated. */
  isIncomplete: boolean
}

/** What the years need of a `PersonLife`, or of a person a form still describes. */
type Life = {
  birth: { date: DateSpan } | null
  death: { date: DateSpan } | null
  state: { kind: "living" | "deceased" }
}

/** Writes the years of a life with as much as is known of them (12l). A living person has no end. */
export function writeLifeYears({ birth, death, state }: Life): LifeYears {
  const born = writeYears(birth?.date)
  const spokenBirth = speakYears("narození", birth?.date)
  if (state.kind === "living") {
    return toLifeYears(born, "", spokenBirth)
  }
  const spokenDeath = speakYears("úmrtí", death?.date)
  return toLifeYears(
    born,
    writeYears(death?.date),
    `${spokenBirth}, ${spokenDeath}`
  )
}

function toLifeYears(born: string, died: string, spoken: string): LifeYears {
  // The spaces are those of a span of dates (15b).
  const isSpaced = /\s/.test(born + died)
  return {
    text: isSpaced ? `${born}\u00A0– ${died}`.trim() : `${born}–${died}`,
    spoken,
    isIncomplete: (born + died).includes("?"),
  }
}

/** The years of one date. Its span is written with _až_, because here the dash ends the birth. */
function writeYears(date?: DateSpan): string {
  if (date === undefined) return "?"
  const { end, start } = date
  const first = keepTogether(writeYear(start))
  if (end === null || end.year === start.year) return first
  return `${first}\u00A0až ${keepTogether(writeYear(end))}`
}

function writeYear(date: PartialDate): string {
  if (date.year === undefined) return "?"
  return "month" in date ? String(date.year) : writePartialDate(date)
}

function speakYears(event: "narození" | "úmrtí", date?: DateSpan): string {
  if (date === undefined) return `rok ${event} neznámý`
  const { end, start } = date
  if (end !== null && end.year !== start.year) {
    return `${event} ${speakSide(start)} až ${speakSide(end)}`
  }
  if (start.precision !== "unknown") return `${event} ${writeYear(start)}`
  const estimate =
    start.year === undefined ? "" : `, odhad pro řazení ${start.year}`
  return `rok ${event} neznámý${estimate}`
}

function speakSide(date: PartialDate): string {
  if (date.precision !== "unknown") return writeYear(date)
  return date.year === undefined
    ? "neznámý rok"
    : `neznámý rok, odhad pro řazení ${date.year}`
}