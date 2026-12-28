import { type RelationshipRole, toRole } from "./public/relationship-role.ts"

const PARAMETER = "role"

/** The role the form of a relationship opens with, when what led to it says so: a gap knows who is missing. */
export function readPresetRole({
  searchParams,
}: URL): RelationshipRole | undefined {
  return toRole(searchParams.get(PARAMETER) ?? "")
}

/** The role as a parameter of the address. */
export function toPresetRoleParams(
  role: RelationshipRole
): Record<string, string> {
  return { [PARAMETER]: role }
}

/** The address of a form with the role added to it. */
export function presetRole(formHref: string, role: RelationshipRole): string {
  const [path = "", search] = formHref.split("?")
  const searchParams = new URLSearchParams(search)
  searchParams.set(PARAMETER, role)
  return `${path}?${searchParams}`
}