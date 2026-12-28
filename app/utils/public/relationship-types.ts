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

/** A partner after a divorce or a break-up. Whoever was widowed is not one: that marriage has not ended so. */
export const isFormerPartner = (kinship: Kinship) =>
  kinship === "ex-spouse" || kinship === "ex-partner"

/** The kinds of siblings the parents tell apart (14s). Whoever writes a sibling down writes no kind. */
export const SIBLING_KINDS = [
  "sibling",
  "half-sibling",
  "step-sibling",
] as const

export type SiblingKind = (typeof SIBLING_KINDS)[number]

/** What one person is to another as the archive says it, which is more than anybody can write down. */
export type Kinship = RelationshipType | SiblingKind

/** What is written down of it. Whoever is written down as a sibling is one of any kind. */
export function toWrittenType(kinship: Kinship): RelationshipType {
  return kinship === "half-sibling" || kinship === "step-sibling"
    ? "sibling"
    : kinship
}

/** What the other person is in return. A sibling of any kind is the same. */
export function invertKinship(kinship: Kinship): Kinship {
  return kinship === "half-sibling" || kinship === "step-sibling"
    ? kinship
    : INVERSE_TYPES[kinship]
}