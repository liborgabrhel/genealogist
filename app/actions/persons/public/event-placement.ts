/**
 * What the form that corrects an event asks of somebody linked to it whom nobody has placed (15k): to
 * leave them so, whose it is, or to take them away.
 */
export const EVENT_PLACEMENTS = [
  "unplaced",
  "own",
  "related",
  "removed",
] as const

export type EventPlacement = (typeof EVENT_PLACEMENTS)[number]

/** The answers by the id of the person. */
export type EventPlacements = Record<string, EventPlacement>

const PREFIX = "placement."

/** The name of the field that asks it of a person. */
export const toPlacementName = (personId: string): string => PREFIX + personId

/** Whom a field asks it of; `undefined` when it is another field. */
export const readPlacementName = (name: string): string | undefined =>
  name.startsWith(PREFIX) ? name.slice(PREFIX.length) : undefined