import { type RelationshipType } from "../../../utils/public/relationship-types.ts"

/** What the form asks (14a). A partner is one role, and what kind of partner another answer. */
export const RELATIONSHIP_ROLES = [
  "parent",
  "child",
  "partner",
  "sibling",
  "step-parent",
  "step-child",
] as const

export type RelationshipRole = (typeof RELATIONSHIP_ROLES)[number]

export const ROLE_LABELS: Record<RelationshipRole, string> = {
  parent: "Rodič",
  child: "Dítě",
  partner: "Partner",
  sibling: "Sourozenec",
  "step-parent": "Nevlastní rodič",
  "step-child": "Nevlastní dítě",
}

/** What the form asks of a partner: the kind and whether it is over, in one answer (14f). */
export const PARTNERSHIPS = [
  "spouse",
  "partner",
  "ex-spouse",
  "ex-partner",
] as const satisfies RelationshipType[]

/**
 * The answers of the form as they are stored, or `undefined` while one is missing. The second is read
 * only for a partner.
 */
export function toRelationshipType(
  role: string,
  partnership: string
): RelationshipType | undefined {
  if (role === "partner") {
    return PARTNERSHIPS.find((type) => type === partnership)
  }
  return toRole(role) as Exclude<RelationshipRole, "partner"> | undefined
}

/** The answer of the form that asks for a relationship of this type. */
export function toFormRole(type: RelationshipType): RelationshipRole {
  return toRole(type) ?? "partner"
}

/** The role a control holds, `undefined` for an empty one. */
export function toRole(value: string): RelationshipRole | undefined {
  return RELATIONSHIP_ROLES.find((role) => role === value)
}