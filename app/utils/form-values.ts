import { type Issue } from "remix/data-schema"
import * as schema from "remix/data-schema"

/** The errors of a form by the name of the field, as its page draws them. */
export type FieldErrors = Record<string, string[]>

/** A text that has to be filled in. */
export function requiredText(message = "Vyplň toto pole") {
  return schema
    .defaulted(schema.string(), "")
    .transform((value) => value.trim())
    .refine((value) => value !== "", message)
}

/** A text that may stay empty, which is `null`. */
export const optionalText = schema
  .defaulted(schema.string(), "")
  .transform((value) => value.trim() || null)

/** The ids chosen in a list; one sent twice is still one choice. */
export const chosenIds = schema
  .array(schema.string())
  .transform((ids) => [...new Set(ids)])

/** What the browser sent for a text field, to draw the form with it again. */
export function readText(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === "string" ? value : ""
}

export function readTexts(formData: FormData, name: string): string[] {
  return formData.getAll(name).filter((value) => typeof value === "string")
}

/** @param prefix Goes before every name, for the fields of a row such as `events[0].`. */
export function toFieldErrors(
  issues: readonly Issue[],
  prefix = ""
): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of issues) {
    const name = `${prefix}${String(issue.path?.[0] ?? "")}`
    ;(errors[name] ??= []).push(issue.message)
  }
  return errors
}