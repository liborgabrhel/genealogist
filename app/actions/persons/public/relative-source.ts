/** Where the other person of a relationship comes from: chosen in the archive, or written down with it. */
export type RelativeSource = "archive" | "new"

/** The source a control holds. Without one the form asks for somebody in the archive. */
export function toRelativeSource(value: string): RelativeSource {
  return value === "new" ? "new" : "archive"
}