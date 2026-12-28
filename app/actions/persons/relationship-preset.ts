import {
  PARTNERSHIPS,
  type RelationshipRole,
  toRole,
} from "./public/relationship-role.ts"

const ROLE = "role"
const PARTNERSHIP = "partnership"
const WITH = "with"

/**
 * What the form of a relationship opens with chosen, when what led to it says so: a gap knows who is
 * missing, and a wedding whose marriage it is.
 */
export type RelationshipPreset = {
  role: RelationshipRole
  /** The kind of a partner. */
  partnership?: (typeof PARTNERSHIPS)[number]
  /** The id of the other person. They may have stopped fitting since. */
  relativeId?: string
}

/** Reads it from the address of the form, `undefined` when it does not name a role. */
export function readRelationshipPreset({
  searchParams,
}: URL): RelationshipPreset | undefined {
  const role = toRole(searchParams.get(ROLE) ?? "")
  if (role === undefined) return undefined
  const partnership = searchParams.get(PARTNERSHIP)
  return {
    role,
    partnership: PARTNERSHIPS.find((each) => each === partnership),
    relativeId: searchParams.get(WITH) ?? undefined,
  }
}

export const toRelationshipPresetParams = ({
  partnership,
  relativeId,
  role,
}: RelationshipPreset): Record<string, string> => ({
  [ROLE]: role,
  ...(partnership && { [PARTNERSHIP]: partnership }),
  ...(relativeId && { [WITH]: relativeId }),
})

/** The address of a form with the role added to it. */
export function presetRole(formHref: string, role: RelationshipRole): string {
  const [path = "", search] = formHref.split("?")
  const searchParams = new URLSearchParams(search)
  searchParams.set(ROLE, role)
  return `${path}?${searchParams}`
}