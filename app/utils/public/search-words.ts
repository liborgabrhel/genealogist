import { foldText } from "./fold-text.ts"

/** The words of a search for `hasWords()`. An empty search has one that is in every name. */
export function readSearchWords(search: string): string[] {
  return foldText(search).split(/\s+/)
}

/** Whether every word is a part of one of the names, whatever their case and accents. */
export function hasWords(names: (string | null)[], words: string[]): boolean {
  const folded = names.filter((name) => name !== null).map(foldText)
  return words.every((word) => folded.some((name) => name.includes(word)))
}