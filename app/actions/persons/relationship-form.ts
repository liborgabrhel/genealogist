import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import { type NewRelationship } from "../../data/relationships.server.ts"
import {
  type FieldErrors,
  optionalText,
  readText,
  requiredText,
  toFieldErrors,
} from "../../utils/form-values.ts"
import { PARTNERSHIPS, RELATIONSHIP_ROLES } from "./public/relationship-role.ts"
import {
  PARTNERSHIP_REQUIRED,
  RELATIVE_REQUIRED,
} from "./public/relative-sentences.ts"

/** The answers of the form as somebody gave them, to draw it with them again. */
export type RelationshipValues = {
  role: string
  partnership: string
  /** The id of the other person. */
  relative: string
  note: string
}

export const EMPTY_RELATIONSHIP: RelationshipValues = {
  role: "",
  partnership: "",
  relative: "",
  note: "",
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
  relative: formSchema.field(requiredText(RELATIVE_REQUIRED)),
  note: formSchema.field(optionalText),
})

const partnerForm = formSchema.object({
  partnership: formSchema.field(choiceOf(PARTNERSHIPS, PARTNERSHIP_REQUIRED)),
})

/** Reads the form: the relationship to the person it describes, or what is wrong with it by field. */
export function parseRelationshipForm(
  formData: FormData,
  personId: string
): { errors: FieldErrors; relationship?: NewRelationship } {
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

  const { note, relative, role } = form.value
  const type = role === "partner" ? partner!.value.partnership : role
  return {
    errors,
    relationship: { personId, relativeId: relative, type, note },
  }
}

export function readRelationshipValues(formData: FormData): RelationshipValues {
  return {
    role: readText(formData, "role"),
    partnership: readText(formData, "partnership"),
    relative: readText(formData, "relative"),
    note: readText(formData, "note"),
  }
}