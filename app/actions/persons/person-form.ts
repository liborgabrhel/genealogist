import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import { type NewEvent, type NewPerson } from "../../data/persons.server.ts"
import {
  chosenIds,
  type FieldErrors,
  optionalText,
  readText,
  readTexts,
  requiredText,
  toFieldErrors,
} from "../../utils/form-values.ts"
import { eventFieldName, type EventValues } from "./public/event-values.ts"

/** The texts of the form as somebody typed them, to draw it with them again. */
export type PersonValues = {
  firstName: string
  lastName: string
  birthLastName: string
  isAlive: boolean
  gender: string
  nationality: string
  ethnicity: string
  religiousAffiliation: string
  note: string
  eventsToConnect: string[]
  eventsToCreate: EventValues[]
}

const personForm = formSchema.object({
  firstName: formSchema.field(requiredText()),
  lastName: formSchema.field(
    requiredText("Vyplň příjmení, bez něj osobu nejde uložit.")
  ),
  birthLastName: formSchema.field(optionalText),
  // An unchecked checkbox is not sent at all.
  isAlive: formSchema.field(
    schema.optional(schema.string()).transform((value) => value !== undefined)
  ),
  gender: formSchema.field(optionalText),
  nationality: formSchema.field(optionalText),
  ethnicity: formSchema.field(optionalText),
  religiousAffiliation: formSchema.field(optionalText),
  note: formSchema.field(optionalText),
  eventsToConnect: formSchema.fields(chosenIds),
})

const eventForm = schema.object({
  name: requiredText(),
  type: requiredText(),
  date: optionalText.refine(
    (value) => value === null || isCalendarDay(value),
    "Zadej platné datum"
  ),
  place: optionalText,
  note: optionalText,
})

function isCalendarDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const day = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value)
}

/** Reads the form: the person it describes, or what is wrong with it by the field's name. */
export function parsePersonForm(formData: FormData): {
  errors: FieldErrors
  person?: NewPerson
} {
  const person = schema.parseSafe(personForm, formData)
  const errors = person.success ? {} : toFieldErrors(person.issues)

  const eventsToCreate: NewEvent[] = []
  for (const [index, values] of readEvents(formData).entries()) {
    const event = schema.parseSafe(eventForm, values)
    if (event.success) eventsToCreate.push(event.value)
    else {
      Object.assign(
        errors,
        toFieldErrors(event.issues, eventFieldName(index, ""))
      )
    }
  }

  if (!person.success || Object.keys(errors).length > 0) return { errors }
  return { errors, person: { ...person.value, eventsToCreate } }
}

export function readPersonValues(formData: FormData): PersonValues {
  return {
    firstName: readText(formData, "firstName"),
    lastName: readText(formData, "lastName"),
    birthLastName: readText(formData, "birthLastName"),
    isAlive: formData.has("isAlive"),
    gender: readText(formData, "gender"),
    nationality: readText(formData, "nationality"),
    ethnicity: readText(formData, "ethnicity"),
    religiousAffiliation: readText(formData, "religiousAffiliation"),
    note: readText(formData, "note"),
    eventsToConnect: readTexts(formData, "eventsToConnect"),
    eventsToCreate: readEvents(formData),
  }
}

/** The new events, whose rows are numbered from zero without a gap. */
function readEvents(formData: FormData): EventValues[] {
  const events: EventValues[] = []
  while (formData.has(eventFieldName(events.length, "name"))) {
    const read = (name: keyof EventValues) =>
      readText(formData, eventFieldName(events.length, name))
    events.push({
      name: read("name"),
      type: read("type"),
      date: read("date"),
      place: read("place"),
      note: read("note"),
    })
  }
  return events
}