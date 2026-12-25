/**
 * How a person is called everywhere; one whose first name nobody knows by the last name alone (12b).
 * Where they have to be told from others, their role follows, _Malý (otec osoby Alois Malý)_ (12p).
 */
export function writePersonName(
  firstName: string | null,
  lastName: string,
  role?: string
): string {
  const name = [firstName, lastName].filter(Boolean).join(" ")
  return role === undefined ? name : `${name} (${role})`
}