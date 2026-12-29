import { type EventList } from "../../data/event-list.server.ts"

/** The event after the one on the page, and the one before it, on another page too. */
export function findNeighbourIds(
  { nextId, previousId, rows }: EventList,
  eventId: string
): string[] {
  const ids = [previousId, ...rows.map(({ id }) => id), nextId]
  const index = ids.indexOf(eventId)
  if (index === -1) return []
  return [ids[index + 1], ids[index - 1]].filter((id) => typeof id === "string")
}