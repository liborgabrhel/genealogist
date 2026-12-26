import {
  type DateSpan,
  keepTogether,
  type PartialDate,
  writeDateSpan,
  writePartialDate,
} from "./public/date-text.ts"

export type DateDescription = {
  /** The date as it is written, which breaks only after the dash of a span. */
  text: string
  /** What is not certain about it, in a word, so that nobody has to read it from a question mark. */
  doubt?: string
  /** The same for a screen reader, which would skip the question mark. */
  spoken?: string
}

const ESTIMATE = "odhad pro řazení"

/** Says when something happened and what of it nobody knows (15b). `okolo` is a date like any other. */
export function describeDate(date: DateSpan): DateDescription {
  const { end, start } = date
  const text = writeDateSpan(date)
    .split(" – ")
    .map(keepTogether)
    .join("\u00A0– ")
  if (end === null) {
    if (start.precision !== "unknown" || start.year === undefined) {
      return { text }
    }
    return {
      text,
      doubt: ESTIMATE,
      spoken: `datum neznámé, ${ESTIMATE} ${start.year}`,
    }
  }

  const isStartUnknown = start.precision === "unknown"
  const isEndUnknown = end.precision === "unknown"
  if (!isStartUnknown && !isEndUnknown) return { text }
  return {
    text,
    doubt:
      isStartUnknown && isEndUnknown
        ? ESTIMATE
        : `${isStartUnknown ? "začátek" : "konec"} neznámý`,
    spoken: `${speakSide("začátek", start)}, ${speakSide("konec", end)}`,
  }
}

function speakSide(side: "začátek" | "konec", date: PartialDate): string {
  if (date.precision !== "unknown") return `${side} ${writePartialDate(date)}`
  if (date.year === undefined) return `${side} neznámý`
  return `${side} neznámý, ${ESTIMATE} ${date.year}`
}