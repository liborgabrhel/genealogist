import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import { type EventTypeKey } from "../../data/event-columns.ts"
import { type EventCorrection } from "../../data/event-correction.server.ts"
import { type EventRecord } from "../../data/event-record.server.ts"
import {
  type EventTypeListItem,
  findEventType,
} from "../../data/event-types.server.ts"
import { type NewEvent } from "../../data/new-event.server.ts"
import { dateSpan, singleDate, writeDateValue } from "../../utils/form-date.ts"
import {
  chosenIds,
  type FieldErrors,
  optionalText,
  readText,
  readTexts,
  requiredText,
  toFieldErrors,
} from "../../utils/form-values.ts"
import { type DateSpan } from "../../utils/public/date-text.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { type EventPreset } from "./event-preset.ts"
import {
  EVENT_PLACEMENTS,
  type EventPlacement,
  type EventPlacements,
  readPlacementName,
} from "./public/event-placement.ts"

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
  /** Only the form of an older event asks for it. */
  description?: string
  /** What is to become of those linked to the event whom nobody has placed. */
  placements?: EventPlacements
}

/**
 * The form nobody has written in yet.
 *
 * @param known The type and the place it opens with, of the last event or of what led to it.
 * @param personId The person whose page the form lies over, when it lies over one.
 */
export function toPresetValues(
  { otherOwnerId, personRole }: EventPreset,
  known: { place?: string | null; typeName?: string },
  personId?: string
): EventValues {
  const others = otherOwnerId === undefined ? [] : [otherOwnerId]
  const own = personId === undefined ? [] : [personId]
  return {
    type: known.typeName ?? "",
    name: "",
    date: "",
    place: known.place ?? "",
    note: "",
    owners: personRole === "own" ? [...own, ...others] : others,
    related: personRole === "related" ? own : [],
  }
}

/** The form with what the archive has. */
export function toRecordedValues(event: EventRecord): EventValues {
  const { description, unplacedIds } = event
  return {
    type: event.type.name,
    name: event.name ?? "",
    date: writeDateValue(event.date),
    place: event.place ?? "",
    note: event.note ?? "",
    owners: event.ownerIds,
    related: event.relatedIds,
    ...(description !== null && { description }),
    placements: Object.fromEntries(unplacedIds.map((id) => [id, "unplaced"])),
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
    ...(formData.has("description") && {
      description: readText(formData, "description"),
    }),
    placements: readPlacements(formData),
  }
}

/** Somebody chosen in one of the two fields is placed by it. */
function readPlacements(formData: FormData): EventPlacements {
  const chosen = new Set(
    [...formData.getAll("owners"), ...formData.getAll("related")].map(String)
  )
  const placements: EventPlacements = {}
  for (const [name, value] of formData) {
    const id = readPlacementName(name)
    if (id === undefined || chosen.has(id)) continue
    placements[id] =
      EVENT_PLACEMENTS.find((placement) => placement === value) ?? "unplaced"
  }
  return placements
}

/** The form without those who are not in the archive any more. */
export function dropMissingPersons(
  values: EventValues,
  persons: PersonChoice[]
): EventValues {
  const known = new Set(persons.map(({ id }) => id))
  return {
    ...values,
    owners: values.owners.filter((id) => known.has(id)),
    related: values.related.filter((id) => known.has(id)),
    ...(values.placements && {
      placements: Object.fromEntries(
        Object.entries(values.placements).filter(([id]) => known.has(id))
      ),
    }),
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

/**
 * Reads the form: the event it describes, or what is wrong with it by the field's name.
 *
 * @param types The types the archive has, which say what may be written as the date.
 */
export function parseEventForm(
  formData: FormData,
  types: EventTypeListItem[]
): { errors: FieldErrors; event?: NewEvent } {
  const { errors, fields } = parseFields(
    formData,
    isLifeEvent(findTypeKey(formData, types)) ? singleDate : dateSpan
  )
  const { owners, related } = readEventValues(formData)
  if (owners.length + related.length === 0) {
    errors["owners"] = [NOBODY_CHOSEN]
  }
  if (fields === undefined || Object.keys(errors).length > 0) return { errors }
  const { owners: ownerIds, related: relatedIds, ...event } = fields
  return { errors, event: { ...event, ownerIds, relatedIds } }
}

/**
 * Reads the form that corrects an event. The date is not judged again as long as it and the type are what
 * the archive has: an older birth may still be a span.
 */
export function parseEventCorrection(
  formData: FormData,
  types: EventTypeListItem[],
  recorded: EventRecord
): { errors: FieldErrors; correction?: EventCorrection; placedIds: string[] } {
  const key = findTypeKey(formData, types)
  const isDateKept =
    key === recorded.type.key &&
    readText(formData, "date").trim() === writeDateValue(recorded.date)
  const date = isLifeEvent(key) ? singleDate : dateSpan
  const { errors, fields } = parseFields(
    formData,
    isDateKept ? schema.createSchema(() => ({ value: recorded.date })) : date
  )

  const { owners, placements = {}, related } = readEventValues(formData)
  const pick = (wanted: EventPlacement) =>
    Object.keys(placements).filter((id) => placements[id] === wanted)
  const placedOwnerIds = pick("own")
  const placedRelatedIds = pick("related")
  const placedIds = [...placedOwnerIds, ...placedRelatedIds]
  const unplacedIds = pick("unplaced")
  if ([...owners, ...related, ...placedIds, ...unplacedIds].length === 0) {
    errors["owners"] = [
      Object.keys(placements).length === 0
        ? NOBODY_CHOSEN
        : "Nech u události aspoň jednu osobu.",
    ]
  }
  if (fields === undefined || Object.keys(errors).length > 0) {
    return { errors, placedIds }
  }
  const { owners: ownerIds, related: relatedIds, ...event } = fields
  return {
    correction: {
      ...event,
      ...(formData.has("description") && {
        description: schema.parse(
          optionalText,
          readText(formData, "description")
        ),
      }),
      ownerIds: [...ownerIds, ...placedOwnerIds],
      relatedIds: [...relatedIds, ...placedRelatedIds],
      unplacedIds,
    },
    errors,
    placedIds,
  }
}

const NOBODY_CHOSEN = "Vyber aspoň jednu osobu v kterémkoli z obou polí."

const findTypeKey = (formData: FormData, types: EventTypeListItem[]) =>
  findEventType(types, readText(formData, "type"))?.key

/** A birth and a death happen at one moment. */
const isLifeEvent = (key: EventTypeKey | null | undefined) =>
  key === "birth" || key === "death"

function parseFields(
  formData: FormData,
  date: schema.Schema<unknown, DateSpan>
) {
  const form = formSchema.object({ ...texts, date: formSchema.field(date) })
  const result = schema.parseSafe(form, formData)
  return result.success
    ? { errors: {} as FieldErrors, fields: result.value }
    : { errors: toFieldErrors(result.issues) }
}