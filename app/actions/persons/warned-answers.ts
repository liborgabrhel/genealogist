import { type RelationshipRole } from "./public/relationship-role.ts"

/**
 * Selects the form while it asks for the relationship a warning was about. The kind of a partner is not
 * among the answers, because only a parent and a child are warned of.
 */
export function selectAnswers(role: RelationshipRole, relativeId: string) {
  const option = `option[value=${JSON.stringify(relativeId)}]`
  return `:has([name="role"][value="${role}"]:checked):has([name="relative"] > ${option}:checked)`
}