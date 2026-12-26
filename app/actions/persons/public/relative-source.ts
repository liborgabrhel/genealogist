/** Where the other person of a relationship comes from: chosen in the archive, or written down with it. */
export type RelativeSource = "archive" | "new"

/**
 * Matches the control while the other person is a new one: the switch, or a hidden field where there is
 * nobody to choose. It says so to CSS too, which is all a page without a script has.
 */
export const NEW_SOURCE_SELECTOR =
  '[name="relativeSource"]:is(:checked, [type="hidden"])'

/** The source a control holds. Without one the form asks for somebody in the archive. */
export function toRelativeSource(value: string): RelativeSource {
  return value === "new" ? "new" : "archive"
}