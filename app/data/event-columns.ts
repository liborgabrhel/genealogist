/** The types of events the app recognises, by the `key` a new name of the type does not change. */
export const EVENT_TYPE_KEYS = [
  "birth",
  "death",
  "marriage",
  "divorce",
  "moving",
] as const

export type EventTypeKey = (typeof EVENT_TYPE_KEYS)[number]

/**
 * Whose event it is: the person's `own`, or only `related` to them, as the birth of a son is to his
 * mother. A link from before the roles has none, and counts for neither.
 */
export const EVENT_ROLES = ["own", "related"] as const

export type EventRole = (typeof EVENT_ROLES)[number]