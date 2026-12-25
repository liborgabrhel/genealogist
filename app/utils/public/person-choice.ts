/** Somebody offered in a form, with what tells them from others of the same name (12c). */
export type PersonChoice = {
  id: string
  firstName: string | null
  lastName: string
  birthLastName: string | null
  /** What they are to a relative, when their first name is missing and they have one (12p). */
  role: string | null
  gender: "male" | "female" | null
  isLiving: boolean
  /** _1902–1978_, for the eye and for a screen reader, as `writeLifeYears()` writes them. */
  years: { text: string; spoken: string; isIncomplete: boolean }
  birthPlace: string | null
  /** Those the archive knows of. */
  childCount: number
}