/** What one person is to another. The archive has no other types, because the tree is drawn by them. */
export const RELATIONSHIP_TYPES = [
  "parent",
  "child",
  "spouse",
  "ex-spouse",
  "partner",
  "ex-partner",
  "step-parent",
  "step-child",
  "sibling",
] as const

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number]

/** What the other person is in return. The database counts the same (`relationships.inverse_type`). */
export const INVERSE_TYPES: Record<RelationshipType, RelationshipType> = {
  parent: "child",
  child: "parent",
  spouse: "spouse",
  "ex-spouse": "ex-spouse",
  partner: "partner",
  "ex-partner": "ex-partner",
  "step-parent": "step-child",
  "step-child": "step-parent",
  sibling: "sibling",
}