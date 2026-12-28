/** What a change that can be taken back was, which says how it is called and taken back. */
export const KEPT_CHANGE_KINDS = [
  "event-deletion",
  "person-deletion",
  "relationship-deletion",
] as const

export type KeptChangeKind = (typeof KEPT_CHANGE_KINDS)[number]