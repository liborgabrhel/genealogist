import { toRelativeSource } from "./relative-source.ts"

/**
 * Has the browser ask for the kind of a partner and for the last name of a new person in their turn. The
 * page itself cannot require them: hidden by another answer, they would stop the form without a word.
 */
export function requireShownFields(form: HTMLFormElement) {
  const values = new FormData(form)
  const isPartner = values.get("role") === "partner"
  const isNew =
    toRelativeSource(String(values.get("relativeSource") ?? "")) === "new"
  const find = (name: string) =>
    form.querySelectorAll<HTMLInputElement>(`[name="${name}"]`)

  for (const kind of find("partnership")) kind.required = isPartner
  for (const lastName of find("lastName")) lastName.required = isNew
}