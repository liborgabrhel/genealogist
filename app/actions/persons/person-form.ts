import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import { type NewEvent, type NewPerson } from "../../data/persons.server.ts"
import { dateSpan } from "../../utils/form-date.ts"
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
  ownEventsToConnect: string[]
  relatedEventsToConnect: string[]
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
  ownEventsToConnect: formSchema.fields(chosenIds),
  relatedEventsToConnect: formSchema.fields(chosenIds),
})

const eventForm = schema.object({
  name: optionalText,
  type: requiredText(),
  date: dateSpan,
  place: optionalText,
  note: optionalText,
})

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
    if (event.success) {
      const role = values.isRelated ? "related" : "own"
      eventsToCreate.push({ ...event.value, role })
    } else {
      Object.assign(
        errors,
        toFieldErrors(event.issues, eventFieldName(index, ""))
      )
    }
  }

  if (!person.success) return { errors }
  const { ownEventsToConnect, relatedEventsToConnect, ...texts } = person.value
  if (relatedEventsToConnect.some((id) => ownEventsToConnect.includes(id))) {
    errors["relatedEventsToConnect"] = [
      "Každou událost vyber jen v jednom ze seznamů.",
    ]
  }
  if (Object.keys(errors).length > 0) return { errors }

  const eventsToConnect: NewPerson["eventsToConnect"] = [
    ...ownEventsToConnect.map((id) => ({ id, role: "own" as const })),
    ...relatedEventsToConnect.map((id) => ({ id, role: "related" as const })),
  ]
  return { errors, person: { ...texts, eventsToConnect, eventsToCreate } }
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
    ownEventsToConnect: readTexts(formData, "ownEventsToConnect"),
    relatedEventsToConnect: readTexts(formData, "relatedEventsToConnect"),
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
      isRelated: formData.has(eventFieldName(events.length, "isRelated")),
    })
  }
  return events
}