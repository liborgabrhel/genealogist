import {
  EVENT_ROLES,
  EVENT_TYPE_KEYS,
  type EventRole,
  type EventTypeKey,
} from "../../data/event-columns.ts"

const AFTER = "after"
const KEPT = "kept"
const TYPE = "type"
const WITH = "with"

/** What the form of an event opens with filled in, beside what is always empty (15f). */
export type EventPreset = {
  /** The id of the event the form has just saved. Its type and place stay for the next one. */
  after?: string
  /** Whose the next event is to the person of the page, until somebody takes them out. */
  personRole?: EventRole
  /** The type of the first event, when what led to the form knows it: a marriage that has no wedding. */
  typeKey?: EventTypeKey
  /** The id of somebody whose the first event is too. */
  otherOwnerId?: string
}

/** Reads it from the address of the form, where it outlives a reload and needs no script. */
export function readEventPreset({ searchParams }: URL): EventPreset {
  const after = searchParams.get(AFTER)
  if (!after) {
    const type = searchParams.get(TYPE)
    return {
      otherOwnerId: searchParams.get(WITH) ?? undefined,
      personRole: "own",
      typeKey: EVENT_TYPE_KEYS.find((key) => key === type),
    }
  }
  const kept = searchParams.get(KEPT)
  return { after, personRole: EVENT_ROLES.find((role) => role === kept) }
}

export function toEventPresetParams({
  after,
  otherOwnerId,
  personRole,
  typeKey,
}: EventPreset): Record<string, string> {
  if (after === undefined) {
    return {
      ...(typeKey && { [TYPE]: typeKey }),
      ...(otherOwnerId && { [WITH]: otherOwnerId }),
    }
  }
  return { [AFTER]: after, ...(personRole && { [KEPT]: personRole }) }
}