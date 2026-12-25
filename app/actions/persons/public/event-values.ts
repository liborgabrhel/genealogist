/** A new event as the form holds it. */
export type EventValues = {
  name: string
  type: string
  date: string
  place: string
  note: string
  /** The event is only related to the person, not their own. */
  isRelated: boolean
}

/** The name of a field of the new event in the given row. */
export function eventFieldName(
  index: number,
  field: keyof EventValues | ""
): string {
  return `eventsToCreate[${index}].${field}`
}