import { type Handle } from "remix/component"

import { type EventFilter, hasYearRange } from "../../data/event-filter.ts"
import { type EventList } from "../../data/event-list.server.ts"
import { EmptyNotice } from "../../ui/empty-notice/component.tsx"
import { IconCalendar } from "../../ui/icon-calendar/component.tsx"
import { CLEAR_FILTER_LINK_ID } from "../persons/event-link-id.ts"
import { ClearFilterLink } from "./clear-filter-link.tsx"

type Props = {
  events: EventList
  /** The last event has just left the filter. */
  isFocused?: boolean
}

/**
 * In place of the events when the filter finds none: what is chosen, and the way out (15u). That no date is
 * left to look for is good news.
 */
export function NothingFound(handle: Handle<Props>) {
  return () => {
    const { events, isFocused } = handle.props
    const { choices, view } = events
    const isOnlyMissing =
      view.isDateMissing && view.typeId === null && !hasYearRange(view)
    const typeName = choices.types.find(({ id }) => id === view.typeId)?.name
    return (
      <EmptyNotice>
        <IconCalendar size={24} />
        {isOnlyMissing ? (
          <>
            <h2>Žádné datum nezbývá k dohledání</h2>
            <p>
              Filtr vynechává události, u kterých je datum ponecháno neznámé.
            </p>
          </>
        ) : (
          <>
            <h2>Filtru neodpovídá žádná událost</h2>
            <p>Vybráno: {writeChoices(view, typeName)}. Zkus změnit výběr.</p>
          </>
        )}
        <ClearFilterLink
          id={CLEAR_FILTER_LINK_ID}
          isButton
          isFocused={isFocused}
          view={view}
        />
      </EmptyNotice>
    )
  }
}

function writeChoices(
  { fromYear, isDateMissing, toYear }: EventFilter,
  typeName: string | undefined
): string {
  return [
    typeName,
    isDateMissing ? "jen s datem k dohledání" : undefined,
    fromYear !== null && toYear !== null
      ? `roky ${fromYear}–${toYear}`
      : fromYear !== null
        ? `roky od ${fromYear}`
        : toYear !== null
          ? `roky do ${toYear}`
          : undefined,
  ]
    .filter((choice) => choice !== undefined)
    .join(", ")
}