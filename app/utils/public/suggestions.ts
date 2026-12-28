import { foldText } from "./fold-text.ts"

/** A value the archive has for a field, and how many records have it. */
export type Suggestion = { name: string; useCount: number }

/** From how many letters on two of them may differ by mistake. In a short word one often makes another. */
const LONG_LENGTH = 8
/** A value this rare may be a typo of one so many times more frequent. */
const RARE_COUNT = 2
const FREQUENT_RATIO = 10

/** The value a text names. Case, accents and the space around it make no other value. */
export function findSame(
  values: Suggestion[],
  text: string
): Suggestion | undefined {
  const word = foldText(text)
  return values.find(({ name }) => foldText(name) === word)
}

/** The values with the text in them: the same one, those that start with it, the others (02n). */
export function findSuggestions(
  values: Suggestion[],
  text: string
): Suggestion[] {
  const word = foldText(text)
  const rank = ({ name }: Suggestion) => {
    const folded = foldText(name)
    if (folded === word) return 0
    return folded.startsWith(word) ? 1 : 2
  }
  return values
    .filter(({ name }) => foldText(name).includes(word))
    .toSorted((first, second) => rank(first) - rank(second))
}

/**
 * The frequent values the text may be a typo of, the most frequent first. A text that is in some value
 * is one nobody has finished yet, and a value the archive has is a typo only when it is rare.
 */
export function findLikelyMeant(
  values: Suggestion[],
  text: string
): Suggestion[] {
  if (text.trim() === "") return []
  const same = findSame(values, text)
  if (same === undefined && findSuggestions(values, text).length > 0) return []
  // The types the archive knows by itself have no use at first, and are right.
  if (same !== undefined && same.useCount === 0) return []
  const useCount = same?.useCount ?? 1
  if (useCount > RARE_COUNT) return []
  return values
    .filter(
      (value) =>
        value !== same &&
        value.useCount >= useCount * FREQUENT_RATIO &&
        isLikelyTypo(text, value.name)
    )
    .toSorted((first, second) => second.useCount - first.useCount)
}

function isLikelyTypo(text: string, other: string): boolean {
  const [first, second] = [foldText(text), foldText(other)]
  const length = Math.min(first.length, second.length)
  return countChanges(first, second) <= (length < LONG_LENGTH ? 1 : 2)
}

/** The fewest letters to add, leave out or replace that make one text of the other. */
function countChanges(first: string, second: string): number {
  let row = Array.from({ length: second.length + 1 }, (_, index) => index)
  for (const [index, letter] of [...first].entries()) {
    const next = [index + 1]
    for (const [other, candidate] of [...second].entries()) {
      next.push(
        Math.min(
          row[other + 1]! + 1,
          next[other]! + 1,
          row[other]! + (letter === candidate ? 0 : 1)
        )
      )
    }
    row = next
  }
  return row.at(-1)!
}