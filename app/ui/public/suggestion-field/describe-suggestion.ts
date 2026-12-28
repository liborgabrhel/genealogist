import { writeCount, writeNumber } from "../../../utils/public/count-text.ts"
import { type Suggestion } from "../../../utils/public/suggestions.ts"

/** What the field says of its values, in the gender and the case of what they are. */
export type SuggestionWords = {
  /** The name of the menu for a screen reader: _Nabídka typů událostí_. */
  menuLabel: string
  /** _Nový typ se uloží spolu s událostí._ */
  newNote: string
  /** _Takový typ v archivu není._ */
  notFound: string
}

const TIMES = ["jednou", "dvakrát", "třikrát", "čtyřikrát"]

/** How often a value is used, for a screen reader, which would read the sign × as a letter. */
export function speakUse({ useCount }: Suggestion): string {
  if (useCount === 0) return UNUSED
  return `použito ${TIMES[useCount - 1] ?? `${writeNumber(useCount)}krát`}`
}

export const UNUSED = "zatím nepoužito"

export function writeSimilarHeading(count: number): string {
  return count === 1 ? "Podobný zápis" : "Podobné zápisy"
}

/** How to get from a text nobody has written yet back to the values there are. */
export const SEARCH_ADVICE = "Smaž text v poli a uvidíš celou nabídku."

/**
 * What is in the menu once somebody has typed, for a screen reader, whose focus stays in the field.
 *
 * @param similar The values the text may be a typo of, when no value has it.
 */
export function speakFound(
  foundCount: number,
  similar: Suggestion[],
  { hasValues, notFound }: { hasValues: boolean; notFound: string }
): string {
  if (foundCount > 0) {
    const verb =
      foundCount === 1 ? "Nalezena" : foundCount < 5 ? "Nalezeny" : "Nalezeno"
    return `${verb} ${writeCount(foundCount, ["shoda", "shody", "shod"])}`
  }
  if (similar.length > 0) {
    const names = similar.map(({ name }) => name).join(", ")
    return `${notFound} ${writeSimilarHeading(similar.length)}: ${names}.`
  }
  return hasValues ? `${notFound} ${SEARCH_ADVICE}` : notFound
}