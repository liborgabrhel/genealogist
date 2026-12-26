import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import {
  hasWords,
  readSearchWords,
} from "../../../utils/public/search-words.ts"

/** How many persons the menu draws. More are found by a longer part of the name. */
export const MENU_LENGTH = 50

/** The persons whose names hold every word of the search, in the order they came in. */
export function findPersons(
  persons: PersonChoice[],
  search: string
): PersonChoice[] {
  const words = readSearchWords(search.trim())
  return persons.filter(({ birthLastName, firstName, lastName }) =>
    hasWords([firstName, lastName, birthLastName], words)
  )
}

/** Persons the archive has and the picker does not offer, with a sentence that says why. */
export type Omission = { persons: PersonChoice[]; sentence: string }

/**
 * What to say of those the search finds in the archive and the menu does not have (14g), if there are
 * any: first those left out, and the subject of the form only when nobody else is found.
 */
export function explainOmission(
  search: string,
  foundCount: number,
  { omission, subject }: { omission?: Omission; subject?: Omission }
): string | undefined {
  if (search.trim() === "") return undefined
  return [omission, foundCount === 0 ? subject : undefined].find(
    (candidate) =>
      candidate !== undefined &&
      findPersons(candidate.persons, search).length > 0
  )?.sentence
}

/**
 * The option marked when the menu opens: the first find, but not the first of the alphabet, which is no
 * find. Without one it is the offer of a new person, the only option then, unless the archive has
 * somebody of that name whom the form leaves out. One Enter would write them down again (14p).
 */
export function findFirstActive({
  foundCount,
  isNewOffered,
  isOmitting,
  search,
}: {
  foundCount: number
  isNewOffered: boolean
  isOmitting: boolean
  search: string
}): number | undefined {
  if (search.trim() === "") return undefined
  return foundCount > 0 || (isNewOffered && !isOmitting) ? 0 : undefined
}

/** The option an arrow leads to. After the last one comes the first again. */
export function moveActive(
  active: number | undefined,
  step: 1 | -1,
  count: number
): number | undefined {
  if (count === 0) return undefined
  if (active === undefined) return step === 1 ? 0 : count - 1
  return (active + step + count) % count
}

/** The chosen ones with one more, who comes first. Where only one can be, they replace the other. */
export function choose(
  chosen: string[],
  id: string,
  isSingle: boolean
): string[] {
  if (chosen.includes(id)) return chosen
  return isSingle ? [id] : [id, ...chosen]
}

/** Takes over what the page says is chosen, and keeps the order of those who were. */
export function adopt(chosen: string[], ids: string[]): string[] {
  return [
    ...chosen.filter((id) => ids.includes(id)),
    ...ids.filter((id) => !chosen.includes(id)),
  ]
}