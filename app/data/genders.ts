/** The sex of a person as the archive keeps it, for the tree to draw by. `null` is not stated. */
export const GENDERS = ["male", "female"] as const

export type Gender = (typeof GENDERS)[number]