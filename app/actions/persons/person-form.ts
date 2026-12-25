import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import { type Gender, GENDERS } from "../../data/genders.ts"
import { type PersonRecord } from "../../data/person-record.server.ts"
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
import {
  EMPTY_LIFE_EVENT,
  type LifeEventValues,
  parseLifeEvent,
  readLifeEventValues,
  toLifeEventValues,
} from "./life-event-form.ts"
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
  birth: LifeEventValues
  death: LifeEventValues
  ownEventsToConnect: string[]
  relatedEventsToConnect: string[]
  eventsToCreate: EventValues[]
}

/** The hidden field with the id of the death that _Žijící_ takes away. */
export const DEATH_TO_REMOVE = "deathToRemove"

export const EMPTY_PERSON: PersonValues = {
  firstName: "",
  lastName: "",
  birthLastName: "",
  isAlive: true,
  gender: "",
  nationality: "",
  ethnicity: "",
  religiousAffiliation: "",
  note: "",
  birth: EMPTY_LIFE_EVENT,
  death: EMPTY_LIFE_EVENT,
  ownEventsToConnect: [],
  relatedEventsToConnect: [],
  eventsToCreate: [],
}

/** Another text comes only from a window left open since the sex was one. */
const gender = schema.createSchema<unknown, Gender | null>((value, context) => {
  if (value === undefined || value === "") return { value: null }
  const known = GENDERS.find((name) => name === value)
  if (known !== undefined) return { value: known }
  return schema.fail(
    "Původní údaj o pohlaví se nepodařilo převzít. Zkontroluj volbu a znovu ulož formulář.",
    context.path
  )
})

const personForm = formSchema.object({
  firstName: formSchema.field(optionalText),
  lastName: formSchema.field(
    requiredText("Vyplň příjmení, bez něj osobu nejde uložit.")
  ),
  birthLastName: formSchema.field(optionalText),
  // An unchecked checkbox is not sent at all.
  isAlive: formSchema.field(
    schema.optional(schema.string()).transform((value) => value !== undefined)
  ),
  gender: formSchema.field(gender),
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

  const birth = parseLifeEvent("birth", readLifeEventValues(formData, "birth"))
  // Of somebody alive it is hidden by the switch, and without a script the browser sends it anyway.
  const death = parseLifeEvent(
    "death",
    formData.has("isAlive")
      ? EMPTY_LIFE_EVENT
      : readLifeEventValues(formData, "death")
  )
  Object.assign(errors, birth.errors, death.errors)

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
  return {
    errors,
    person: {
      ...texts,
      birth: birth.change,
      death: death.change,
      deathToRemove: texts.isAlive
        ? readText(formData, DEATH_TO_REMOVE) || null
        : null,
      eventsToConnect,
      eventsToCreate,
    },
  }
}

/**
 * @param recordedGender Stands in for a sex that was refused: with no option chosen, saving again
 *   would forget the one in the archive.
 */
export function readPersonValues(
  formData: FormData,
  recordedGender: Gender | null = null
): PersonValues {
  const { success: isGenderKnown } = schema.parseSafe(
    gender,
    formData.get("gender") ?? ""
  )
  return {
    firstName: readText(formData, "firstName"),
    lastName: readText(formData, "lastName"),
    birthLastName: readText(formData, "birthLastName"),
    isAlive: formData.has("isAlive"),
    gender: isGenderKnown
      ? readText(formData, "gender")
      : (recordedGender ?? ""),
    nationality: readText(formData, "nationality"),
    ethnicity: readText(formData, "ethnicity"),
    religiousAffiliation: readText(formData, "religiousAffiliation"),
    note: readText(formData, "note"),
    birth: readLifeEventValues(formData, "birth"),
    death: readLifeEventValues(formData, "death"),
    ownEventsToConnect: readTexts(formData, "ownEventsToConnect"),
    relatedEventsToConnect: readTexts(formData, "relatedEventsToConnect"),
    eventsToCreate: readEvents(formData),
  }
}

/** The texts of a person as the archive has them. */
export function toPersonValues(
  person: PersonRecord,
  isAlive: boolean
): PersonValues {
  return {
    ...EMPTY_PERSON,
    firstName: person.first_name ?? "",
    lastName: person.last_name,
    birthLastName: person.birth_last_name ?? "",
    isAlive,
    gender: person.gender ?? "",
    nationality: person.nationality ?? "",
    ethnicity: person.ethnicity ?? "",
    religiousAffiliation: person.religious_affiliation ?? "",
    note: person.note ?? "",
    birth: toLifeEventValues(person.birth),
    death: toLifeEventValues(person.death),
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