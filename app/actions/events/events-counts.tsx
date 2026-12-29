import { css, type Handle } from "remix/component"

import { isFiltered } from "../../data/event-filter.ts"
import { type EventList } from "../../data/event-list.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writeCount, writeNumber } from "../../utils/public/count-text.ts"
import { describeYearRange } from "../../utils/year-range.ts"
import { ClearFilterLink } from "./clear-filter-link.tsx"

const countsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-1)",
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  "& > p": { margin: 0, fontVariantNumeric: "tabular-nums" },
  "& > p:first-child": {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "2px var(--space-4)",
  },
  "& a": {
    position: "relative",
    marginLeft: "var(--space-3)",
    color: "var(--accent-hover)",
    fontWeight: 600,
    whiteSpace: "nowrap",
    "&::before": { content: '""', position: "absolute", inset: "-12px -8px" },
  },
})

/** How many events there are and how many of them the filter has found (15t). */
export function EventsCounts(handle: Handle<{ events: EventList }>) {
  return () => {
    const { events } = handle.props
    const { choices, pageCount, view } = events
    const { withoutYear } = choices
    return (
      <div mix={countsStyle}>
        <p>
          <span>
            <span role="status">{renderCounts(events)}</span>
            {isFiltered(view) && <ClearFilterLink view={view} />}
          </span>
          {pageCount > 1 && (
            <span>
              Strana {writeNumber(view.page)} z {writeNumber(pageCount)}
            </span>
          )}
        </p>
        {withoutYear > 0 && (
          <p>
            {writeEvents(withoutYear)}{" "}
            {withoutYear < 5 && withoutYear > 1 ? "jsou" : "je"} bez roku,
            rozsah let {withoutYear === 1 ? "ji" : "je"} proto vynechává.
          </p>
        )}
      </div>
    )
  }
}

const writeEvents = (count: number): string =>
  writeCount(count, ["událost", "události", "událostí"])

function renderCounts({ eventCount, foundCount, view, years }: EventList) {
  const everything = writeEvents(eventCount)
  // The years are of the whole archive.
  if (isFiltered(view)) {
    return `Nalezeno ${writeNumber(foundCount)} · celkem ${everything}`
  }
  if (years === null) return everything
  const { spoken, text } = describeYearRange(years)
  return (
    <>
      {everything} ·{" "}
      {spoken === undefined ? (
        text
      ) : (
        <>
          <span aria-hidden="true">{text}</span>
          <span mix={hiddenTextStyle}>{spoken}</span>
        </>
      )}
    </>
  )
}