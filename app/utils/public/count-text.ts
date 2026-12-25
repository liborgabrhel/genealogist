const NUMBER_FORMAT = new Intl.NumberFormat("cs")

/** A number as Czech writes it, _1 234_ with a space that does not break. */
export function writeNumber(count: number): string {
  return NUMBER_FORMAT.format(count)
}

/** A count with its noun, in the forms of _1 osoba_, _2 osoby_ and _5 osob_. */
export function writeCount(
  count: number,
  [one, few, many]: [one: string, few: string, many: string]
): string {
  const noun = count === 1 ? one : count >= 2 && count <= 4 ? few : many
  return `${writeNumber(count)} ${noun}`
}

/** A count that does not end one line of a sentence with its noun on the next. */
export function writeBoundCount(
  count: number,
  forms: [one: string, few: string, many: string]
): string {
  return writeCount(count, forms).replace(" ", "\u00A0")
}