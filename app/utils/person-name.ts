/** How a person is called everywhere; one whose first name nobody knows by the last name alone (12b). */
export function writePersonName(
  firstName: string | null,
  lastName: string
): string {
  return [firstName, lastName].filter(Boolean).join(" ")
}