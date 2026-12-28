import { EVENT_ROLES, type EventRole } from "../../data/event-columns.ts"

const AFTER = "after"
const KEPT = "kept"

/** What the form of an event opens with filled in, beside what is always empty (15f). */
export type EventPreset = {
  /** The id of the event the form has just saved. Its type and place stay for the next one. */
  after?: string
  /** Whose the next event is to the person of the page, until somebody takes them out. */
  personRole?: EventRole
}

/** Reads it from the address of the form, where it outlives a reload and needs no script. */
export function readEventPreset({ searchParams }: URL): EventPreset {
  const after = searchParams.get(AFTER)
  if (!after) return { personRole: "own" }
  const kept = searchParams.get(KEPT)
  return { after, personRole: EVENT_ROLES.find((role) => role === kept) }
}

export function toEventPresetParams({
  after,
  personRole,
}: EventPreset): Record<string, string> {
  if (after === undefined) return {}
  return { [AFTER]: after, ...(personRole && { [KEPT]: personRole }) }
}