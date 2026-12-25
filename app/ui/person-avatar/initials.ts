/** The first letters of both names, or of the last one alone. _Ch_ is one letter in Czech. */
export function writeInitials(
  firstName: string | null,
  lastName: string
): string {
  return [firstName, lastName]
    .map((name) => /^ch|^./iu.exec(name?.trim() ?? "")?.[0] ?? "")
    .join("")
}