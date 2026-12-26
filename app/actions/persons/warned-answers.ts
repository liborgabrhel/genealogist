import { NEW_SOURCE_SELECTOR } from "./public/relative-source.ts"
import { type RelationshipValues } from "./relationship-form.ts"

/**
 * Selects the form while it asks for the relationship a warning was about. The kind of a partner is not
 * among the answers, because only a parent and a child are warned of. Nor is what a new person is like:
 * CSS cannot read a text, and the save asks again when it brings another warning.
 */
export function selectAnswers({
  relative,
  relativeSource,
  role,
}: Pick<RelationshipValues, "relative" | "relativeSource" | "role">): string {
  const isRole = selectRole(role)
  const isNew = `:has(${NEW_SOURCE_SELECTOR})`
  if (relativeSource === "new") return isRole + isNew
  const option = `option[value=${JSON.stringify(relative)}]`
  return `${isRole}:not(${isNew}):has([name="relative"] > ${option}:checked)`
}

/** The same for a form that does not ask who the other person is. */
export function selectRole(role: string): string {
  return `:has([name="role"][value="${role}"]:checked)`
}