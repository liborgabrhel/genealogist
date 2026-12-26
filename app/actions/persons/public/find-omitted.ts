import {
  RELATIONSHIP_ROLES,
  type RelationshipRole,
} from "./relationship-role.ts"

/** The ids of those who cannot be each of the roles to the person. */
export type OmittedIds = Record<RelationshipRole, string[]>

/** Those who cannot be chosen: at a role those who do not fit it, before one those who fit none. */
export function findOmitted(
  role: RelationshipRole | undefined,
  omittedIds: OmittedIds
): Set<string> {
  if (role !== undefined) return new Set(omittedIds[role])
  const [first, ...rest] = RELATIONSHIP_ROLES
  return new Set(
    omittedIds[first].filter((id) =>
      rest.every((each) => omittedIds[each].includes(id))
    )
  )
}