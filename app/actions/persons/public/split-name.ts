/**
 * The name somebody searched for as the form of a person takes it: the last word is the last name and
 * the only one too, because without it nobody can be saved (14o). The letters stay as they were typed.
 */
export function splitName(name: string): {
  firstName: string
  lastName: string
} {
  const words = name.split(/\s+/).filter((word) => word !== "")
  return {
    firstName: words.slice(0, -1).join(" "),
    lastName: words.at(-1) ?? "",
  }
}