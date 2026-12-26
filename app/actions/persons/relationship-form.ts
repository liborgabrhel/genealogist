import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import { type NewPerson } from "../../data/persons.server.ts"
import { type NewRelationship } from "../../data/relationships.server.ts"
import {
  type FieldErrors,
  optionalText,
  readText,
  requiredText,
  toFieldErrors,
} from "../../utils/form-values.ts"
import { parseNewRelative, readNewRelativeValues } from "./new-relative-form.ts"
import { EMPTY_PERSON, type PersonValues } from "./person-form.ts"
import {
  PARTNERSHIPS,
  RELATIONSHIP_ROLES,
  type RelationshipRole,
  toRole,
} from "./public/relationship-role.ts"
import {
  PARTNERSHIP_REQUIRED,
  RELATIVE_REQUIRED,
} from "./public/relative-sentences.ts"
import {
  type RelativeSource,
  toRelativeSource,
} from "./public/relative-source.ts"
import { type AskedRelationship } from "./save-relationship.ts"

/** The answers of the form as somebody gave them, to draw it with them again. */
export type RelationshipValues = {
  role: string
  partnership: string
  /** Whether the other person is chosen or written down. What the other way holds is kept too. */
  relativeSource: RelativeSource
  /** The id of the other person, when they are chosen. */
  relative: string
  newRelative: PersonValues
  note: string
}

export const EMPTY_RELATIONSHIP: RelationshipValues = {
  role: "",
  partnership: "",
  relativeSource: "archive",
  relative: "",
  newRelative: EMPTY_PERSON,
  note: "",
}

/** The name under which the form sends back the key of each warning it shows, to confirm it (14k). */
export const CONFIRMED_WARNING = "confirmedWarning"

/** The name of the button that saves a third parent, or the child of one, as a step-relative (14k). */
export const SAVE_AS_STEP = "saveAsStep"

/**
 * The name of the button that saves nothing and turns the form to a new person of the same name as the
 * one whose id it holds (14d).
 */
export const NAMESAKE_OF = "namesakeOf"

const STEP_ROLES: Partial<Record<string, RelationshipRole>> = {
  parent: "step-parent",
  child: "step-child",
}

/** The role that was chosen, or the one the button puts in its place. */
function readRole(formData: FormData): string {
  const role = readText(formData, "role")
  return formData.has(SAVE_AS_STEP) ? (STEP_ROLES[role] ?? role) : role
}

/** One of the offered answers. Another text comes only from outside the form. */
function choiceOf<T extends string>(options: readonly T[], message: string) {
  return schema.createSchema<unknown, T>((value, context) => {
    const known = options.find((option) => option === value)
    if (known !== undefined) return { value: known }
    return schema.fail(message, context.path)
  })
}

const relationshipForm = formSchema.object({
  role: formSchema.field(
    choiceOf(RELATIONSHIP_ROLES, "Vyber, kým je druhá osoba.")
  ),
  note: formSchema.field(optionalText),
})

const chosenRelativeForm = formSchema.object({
  relative: formSchema.field(requiredText(RELATIVE_REQUIRED)),
})

const partnerForm = formSchema.object({
  partnership: formSchema.field(choiceOf(PARTNERSHIPS, PARTNERSHIP_REQUIRED)),
})

/** Reads the form: the relationship to the person it describes, or what is wrong with it by field. */
export function parseRelationshipForm(
  formData: FormData,
  personId: string
): { errors: FieldErrors; relationship?: AskedRelationship } {
  const { errors, relationship } = parseRelationshipAnswers(formData)
  const relative = parseRelative(formData)
  return {
    errors: { ...errors, ...relative.errors },
    ...(relationship !== undefined &&
      relative.answer !== undefined && {
        relationship: { personId, ...relationship, ...relative.answer },
      }),
  }
}

/** Reads what the two are to each other and the note, all that a form without the other person asks. */
export function parseRelationshipAnswers(formData: FormData): {
  errors: FieldErrors
  relationship?: Pick<NewRelationship, "note" | "type">
} {
  const form = schema.parseSafe(relationshipForm, formData)
  // Hidden at any other role, and without a script the browser sends it anyway.
  const partner =
    formData.get("role") === "partner"
      ? schema.parseSafe(partnerForm, formData)
      : undefined
  const errors = {
    ...(!form.success && toFieldErrors(form.issues)),
    ...(partner?.success === false && toFieldErrors(partner.issues)),
  }
  if (!form.success || partner?.success === false) return { errors }

  const role = toRole(readRole(formData))!
  const type = role === "partner" ? partner!.value.partnership : role
  return { errors, relationship: { type, note: form.value.note } }
}

/** The other person, chosen or new. The browser sends the fields of both, and only one is read. */
function parseRelative(formData: FormData): {
  answer?: { relativeId: string } | { newRelative: NewPerson }
  errors: FieldErrors
} {
  if (toRelativeSource(readText(formData, "relativeSource")) === "new") {
    const { errors, person } = parseNewRelative(formData)
    return person === undefined
      ? { errors }
      : { answer: { newRelative: person }, errors }
  }
  const chosen = schema.parseSafe(chosenRelativeForm, formData)
  return chosen.success
    ? { answer: { relativeId: chosen.value.relative }, errors: {} }
    : { errors: toFieldErrors(chosen.issues) }
}

export function readRelationshipValues(formData: FormData): RelationshipValues {
  return {
    role: readRole(formData),
    partnership: readText(formData, "partnership"),
    relativeSource: toRelativeSource(readText(formData, "relativeSource")),
    relative: readText(formData, "relative"),
    newRelative: readNewRelativeValues(formData),
    note: readText(formData, "note"),
  }
}