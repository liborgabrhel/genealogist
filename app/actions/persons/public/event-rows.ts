import { eventFieldName, type EventValues } from "./event-values.ts"

/** A new event on the page. */
export type EventRow = {
  /** Keeps what somebody typed with its row when a row above it is deleted. */
  key: number
  /** Where the row stood in the form the server answered; a row added since has none. */
  submittedIndex?: number
  values: EventValues
}

/** The rows after the server answered them, in the order they were sent. */
export function markSubmitted(rows: EventRow[]): EventRow[] {
  return rows.map((row, index) => ({ ...row, submittedIndex: index }))
}

/** What the server found wrong with a field of the row, wherever the row stands now. */
export function findEventErrors(
  errors: Record<string, string[]>,
  row: EventRow,
  field: keyof EventValues
): string[] | undefined {
  if (row.submittedIndex === undefined) return undefined
  return errors[eventFieldName(row.submittedIndex, field)]
}