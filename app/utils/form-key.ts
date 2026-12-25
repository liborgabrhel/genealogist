import { isCuid } from "@paralleldrive/cuid2"

/** The hidden field that tells one drawing of a form from another (log 0013). */
export const FORM_KEY = "formKey"

/** The key the form was sent with, or `undefined` when it has none of ours. */
export function readFormKey(formData: FormData): string | undefined {
  const key = formData.get(FORM_KEY)
  return typeof key === "string" && isCuid(key) ? key : undefined
}