import { compareDateSpans, hasYear } from "../utils/partial-date.ts"
import { type ArchiveEvent } from "./archive-events.server.ts"

export type EventOrder = {
  sort: "date" | "type" | "place"
  isDescending: boolean
}

const { compare: compareTexts } = new Intl.Collator("cs")

/**
 * Sorts the events, those that are the same by the date (15v). What has no year is last by the date in both
 * directions, and what has no place by the place. SQLite sorts neither Czech nor by how much of a date is
 * known (log 0010).
 */
export function sortEvents(
  events: ArchiveEvent[],
  { isDescending, sort }: EventOrder
): ArchiveEvent[] {
  const direction = isDescending ? -1 : 1
  const compare = {
    date: (first: ArchiveEvent, second: ArchiveEvent) =>
      compareMissing(!hasYear(first.date), !hasYear(second.date)) ||
      direction * compareDateSpans(first.date, second.date),
    type: (first: ArchiveEvent, second: ArchiveEvent) =>
      direction * compareTexts(first.type.name, second.type.name),
    place: (first: ArchiveEvent, second: ArchiveEvent) =>
      compareMissing(first.place === null, second.place === null) ||
      direction * compareTexts(first.place ?? "", second.place ?? ""),
  }[sort]
  return events.toSorted(
    (first, second) => compare(first, second) || compareTimes(first, second)
  )
}

const compareMissing = (isFirst: boolean, isSecond: boolean) =>
  Number(isFirst) - Number(isSecond)

/**
 * By the date; on the same one a birth before and a death after the rest, and then by the name. The id
 * decides what is left, so that no event is on two pages or on none.
 */
function compareTimes(first: ArchiveEvent, second: ArchiveEvent): number {
  return (
    compareDateSpans(first.date, second.date) ||
    rankInLife(first) - rankInLife(second) ||
    compareTexts(
      first.name ?? first.type.name,
      second.name ?? second.type.name
    ) ||
    (first.id < second.id ? -1 : 1)
  )
}

function rankInLife({ type }: ArchiveEvent): number {
  return type.key === "birth" ? 0 : type.key === "death" ? 2 : 1
}