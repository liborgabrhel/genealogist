import { hasYear, isDateUnknown } from "../utils/partial-date.ts"
import { reachesInto } from "../utils/year-range.ts"
import { type ArchiveEvent } from "./archive-events.server.ts"

/** What the events are narrowed down to (15s). */
export type EventFilter = {
  /** The id of a type. */
  typeId: string | null
  /** The first year of a range, and the last. One of them is enough. */
  fromYear: number | null
  toYear: number | null
  /** Only those whose date nobody knows, and nobody has left so. */
  isDateMissing: boolean
}

export const NO_FILTER: EventFilter = {
  typeId: null,
  fromYear: null,
  toYear: null,
  isDateMissing: false,
}

export const hasYearRange = ({ fromYear, toYear }: EventFilter): boolean =>
  fromYear !== null || toYear !== null

export const isFiltered = (filter: EventFilter): boolean =>
  filter.typeId !== null || filter.isDateMissing || hasYearRange(filter)

export function matchesFilter(
  event: ArchiveEvent,
  { fromYear, isDateMissing, toYear, typeId }: EventFilter
): boolean {
  return (
    (typeId === null || event.type.id === typeId) &&
    (!isDateMissing || (isDateUnknown(event.date) && !event.isLeftUndated)) &&
    ((fromYear === null && toYear === null) ||
      reachesInto(event.date, fromYear, toYear))
  )
}

export type EventTypeOption = { id: string; name: string; count: number }

export type EventCounts = {
  /** The types, the most used of the whole archive first. */
  types: EventTypeOption[]
  dateMissing: number
  /** Of those a range leaves out only because they have no year. */
  withoutYear: number
}

/** Counts what each choice would find if the rest of the filter stayed as it is (15t). */
export function countChoices(
  events: ArchiveEvent[],
  types: { id: string; name: string }[],
  filter: EventFilter
): EventCounts {
  const count = (change: Partial<EventFilter>, among = events) =>
    among.filter((event) => matchesFilter(event, { ...filter, ...change }))
      .length
  const byType = Map.groupBy(events, ({ type }) => type.id)
  const countUses = (id: string) => byType.get(id)?.length ?? 0
  return {
    types: types
      .filter(({ id }) => countUses(id) > 0 || id === filter.typeId)
      .toSorted((first, second) => countUses(second.id) - countUses(first.id))
      .map(({ id, name }) => ({
        id,
        name,
        count: count({ typeId: id }, byType.get(id) ?? []),
      })),
    dateMissing: count({ isDateMissing: true }),
    withoutYear: hasYearRange(filter)
      ? count(
          { fromYear: null, toYear: null },
          events.filter(({ date }) => !hasYear(date))
        )
      : 0,
  }
}