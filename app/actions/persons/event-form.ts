import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import {
  type EventTypeListItem,
  findEventType,
} from "../../data/event-types.server.ts"
import { type NewEvent } from "../../data/new-event.server.ts"
import { dateSpan, singleDate } from "../../utils/form-date.ts"
import {
  chosenIds,
  type FieldErrors,
  optionalText,
  readText,
  readTexts,
  requiredText,
  toFieldErrors,
} from "../../utils/form-values.ts"
import { type EventPreset } from "./event-preset.ts"

/** The texts of the form as somebody typed them, to draw it with them again. */
export type EventValues = {
  type: string
  name: string
  date: string
  place: string
  note: string
  /** The ids of those whose event it is. */
  owners: string[]
  /** The ids of those it is only related to. */
  related: string[]
}

/**
 * The form nobody has written in yet.
 *
 * @param known The type and the place it opens with, of the last event or of what led to it.
 */
export function toPresetValues(
  { otherOwnerId, personRole }: EventPreset,
  known: { place?: string | null; typeName?: string },
  personId: string
): EventValues {
  const others = otherOwnerId === undefined ? [] : [otherOwnerId]
  return {
    type: known.typeName ?? "",
    name: "",
    date: "",
    place: known.place ?? "",
    note: "",
    owners: personRole === "own" ? [personId, ...others] : others,
    related: personRole === "related" ? [personId] : [],
  }
}

export function readEventValues(formData: FormData): EventValues {
  return {
    type: readText(formData, "type"),
    name: readText(formData, "name"),
    date: readText(formData, "date"),
    place: readText(formData, "place"),
    note: readText(formData, "note"),
    owners: readTexts(formData, "owners"),
    related: readTexts(formData, "related"),
  }
}

const texts = {
  type: formSchema.field(requiredText("Vyplň typ události.")),
  name: formSchema.field(optionalText),
  place: formSchema.field(optionalText),
  note: formSchema.field(optionalText),
  owners: formSchema.fields(chosenIds),
  related: formSchema.fields(chosenIds),
}
const eventForm = formSchema.object({
  ...texts,
  date: formSchema.field(dateSpan),
})
/** A birth and a death happen at one moment. */
const lifeEventForm = formSchema.object({
  ...texts,
  date: formSchema.field(singleDate),
})

/**
 * Reads the form: the event it describes, or what is wrong with it by the field's name.
 *
 * @param types The types the archive has, which say what may be written as the date.
 */
export function parseEventForm(
  formData: FormData,
  types: EventTypeListItem[]
): { errors: FieldErrors; event?: NewEvent } {
  const key = findEventType(types, readText(formData, "type"))?.key
  const form = key === "birth" || key === "death" ? lifeEventForm : eventForm
  const result = schema.parseSafe(form, formData)
  const errors = result.success ? {} : toFieldErrors(result.issues)
  const { owners, related } = readEventValues(formData)
  if (owners.length + related.length === 0) {
    errors["owners"] = ["Vyber aspoň jednu osobu v kterémkoli z obou polí."]
  }
  if (!result.success || Object.keys(errors).length > 0) return { errors }
  const { owners: ownerIds, related: relatedIds, ...event } = result.value
  return { errors, event: { ...event, ownerIds, relatedIds } }
}