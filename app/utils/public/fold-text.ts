/** A text without case, accents and the space around it, for telling whether two are the same word. */
export function foldText(text: string): string {
  return text
    .trim()
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")
    .toLowerCase()
}