import * as schema from "remix/data-schema"

import {
  type LifeEventChange,
  type LifeEventKey,
  type RecordedLifeEvent,
} from "../../data/life-events.server.ts"
import { singleDate } from "../../utils/form-date.ts"
import {
  type FieldErrors,
  optionalText,
  readText,
  toFieldErrors,
} from "../../utils/form-values.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"

/** The texts of a birth or a death, and those the form came with, which say what was changed. */
export type LifeEventValues = {
  date: string
  place: string
  recordedDate: string
  recordedPlace: string
}

export const EMPTY_LIFE_EVENT: LifeEventValues = {
  date: "",
  place: "",
  recordedDate: "",
  recordedPlace: "",
}

/** The texts of what the archive has. */
export function toLifeEventValues(
  recorded: RecordedLifeEvent | null
): LifeEventValues {
  if (recorded === null) return EMPTY_LIFE_EVENT
  const { end, start } = recorded.date
  // An empty field would say that nothing is recorded.
  const isUnknown = end === null && start.year === undefined
  const date = isUnknown ? "neznámé" : writeDateSpan(recorded.date)
  const place = recorded.place ?? ""
  return { date, place, recordedDate: date, recordedPlace: place }
}

export function lifeEventFieldName(
  key: LifeEventKey,
  name: keyof LifeEventValues
): string {
  return `${key}.${name}`
}

export function readLifeEventValues(
  formData: FormData,
  key: LifeEventKey
): LifeEventValues {
  const read = (name: keyof LifeEventValues) =>
    readText(formData, lifeEventFieldName(key, name))
  return {
    date: read("date"),
    place: read("place"),
    recordedDate: read("recordedDate"),
    recordedPlace: read("recordedPlace"),
  }
}

/**
 * Reads what somebody changed since the form was drawn. The rest is left out, so it neither takes back
 * what another window has saved since, nor is refused: an older birth may still be a span.
 */
export function parseLifeEvent(
  key: LifeEventKey,
  values: LifeEventValues
): { change: LifeEventChange; errors: FieldErrors } {
  const change: LifeEventChange = {}
  if (values.place.trim() !== values.recordedPlace.trim()) {
    change.place = schema.parse(optionalText, values.place)
  }
  if (values.date.trim() === values.recordedDate.trim()) {
    return { change, errors: {} }
  }
  const date = schema.parseSafe(singleDate, values.date)
  if (date.success) {
    change.date = values.date.trim() === "" ? null : date.value
    return { change, errors: {} }
  }
  const { "": messages = [] } = toFieldErrors(date.issues)
  return { change, errors: { [lifeEventFieldName(key, "date")]: messages } }
}