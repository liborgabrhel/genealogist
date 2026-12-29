import { css, type Handle } from "remix/component"

import { hasYearRange } from "../../data/event-filter.ts"
import { Button } from "../../ui/public/button/component.tsx"
import { selectStyle } from "../../ui/public/field-control-style.ts"
import { IconChevronDown } from "../../ui/public/icon-chevron-down/component.tsx"
import { LiveFilter } from "../../ui/public/live-filter/component.tsx"
import { writeNumber } from "../../utils/public/count-text.ts"
import {
  DEFAULT_EVENTS_VIEW,
  hrefToEvents,
  type ShownEvents,
  toEventsParams,
  type UnreadYears,
} from "./events-view.ts"
import { YearRange } from "./year-range.tsx"

type Props = {
  events: ShownEvents
  /** A range that cannot be read, as it was written. */
  unreadYears?: UnreadYears
}

const filterStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-2) var(--space-3)",
  color: "var(--text-secondary)",
  font: "var(--type-body)",
})

/* As wide as lets the filter stand on one line of a window of 1280 px (15s). */
const typeStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "center",
  flex: "0 1 230px",
  "& > select": { minHeight: "40px" },
  "& > svg": {
    gridArea: "1 / 1",
    justifySelf: "end",
    marginInlineEnd: "11px",
    color: "var(--text-muted)",
    pointerEvents: "none",
  },
  "&[data-is-on] > select": {
    borderColor: "var(--accent-solid)",
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
  },
  "@media (width < 48rem)": {
    flex: "1 1 130px",
    minWidth: 0,
    "& > select": { minHeight: "44px" },
  },
})

/* Amber as the cards it leads to, as long as there are any. Whether it is on, says the tick too. */
const missingStyle = css({
  "--missing-line": "var(--border-default)",
  "--missing-fill": "var(--bg-surface-raised)",
  "--missing-text": "var(--text-secondary)",
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--space-2)",
  minHeight: "40px",
  padding: "0 var(--space-3)",
  border: "1px solid var(--missing-line)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--missing-fill)",
  color: "var(--missing-text)",
  cursor: "pointer",
  whiteSpace: "nowrap",
  "&:has(:checked)": {
    "--missing-line": "var(--accent-solid)",
    "--missing-fill": "var(--accent-subtle)",
    "--missing-text": "var(--accent-text)",
  },
  "&[data-has-some]": {
    "--missing-line": "var(--warning-line)",
    "--missing-fill": "var(--warning-tint)",
    "--missing-text": "var(--warning-text)",
    "&:has(:checked)": {
      "--missing-line": "var(--warning)",
      "--missing-fill": "var(--warning-subtle)",
    },
  },
  "&:has(:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "1px",
  },
  "& > input": {
    flex: "none",
    width: "17px",
    height: "17px",
    margin: 0,
    cursor: "inherit",
    "&:focus-visible": { outline: "none" },
  },
  "& > b": { fontWeight: 600, fontVariantNumeric: "tabular-nums" },
  "@media (width < 48rem)": { minHeight: "44px" },
})

const errorStyle = css({
  flexBasis: "100%",
  margin: 0,
  color: "var(--danger)",
  font: "var(--type-hint)",
})

/**
 * Narrows the events down by their type, a missing date and a range of years (15s). All of it stands on the
 * page, and each control says by itself whether it is on. Without a script the button sends it.
 */
export function EventsFilter(handle: Handle<Props>) {
  const errorId = `events-filter-error-${handle.id}`
  return () => {
    const { events, unreadYears } = handle.props
    const { choices, view } = events
    const values = {
      dates: view.isDateMissing ? "missing" : "",
      eventType: view.typeId ?? "",
      fromYear: unreadYears?.fromYear ?? String(view.fromYear ?? ""),
      toYear: unreadYears?.toYear ?? String(view.toYear ?? ""),
    }
    const { after, layout, order, sort } = toEventsParams(view)
    return (
      <form
        action={hrefToEvents({
          ...DEFAULT_EVENTS_VIEW,
          entry: view.entry && {},
        })}
        aria-label="Filtr událostí"
        // A browser would write back into it what it held before the page was loaded again.
        autocomplete="off"
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
        mix={filterStyle}
        role="search"
      >
        <div data-is-on={view.typeId === null ? undefined : ""} mix={typeStyle}>
          <select
            aria-label="Typ události"
            defaultValue={values.eventType}
            mix={selectStyle}
            name="eventType"
          >
            <option value="">Všechny typy</option>
            {choices.types.map(({ count, id, name }) => (
              <option key={id} value={id}>
                {name} ({writeNumber(count)})
              </option>
            ))}
          </select>
          <IconChevronDown />
        </div>
        <label
          data-has-some={choices.dateMissing > 0 ? "" : undefined}
          mix={missingStyle}
        >
          <input
            defaultChecked={view.isDateMissing}
            name="dates"
            type="checkbox"
            value="missing"
          />
          <span>Jen s datem k dohledání</span>
          <b>{writeNumber(choices.dateMissing)}</b>
        </label>
        <YearRange
          errorId={unreadYears === undefined ? undefined : errorId}
          isOn={hasYearRange(view)}
          values={values}
          view={view}
        >
          <Button type="submit">Použít</Button>
        </YearRange>
        {unreadYears !== undefined && (
          <p id={errorId} mix={errorStyle}>
            Napiš rok čtyřmi číslicemi, třeba 1931.
          </p>
        )}
        {Object.entries({ after, layout, order, sort }).map(
          ([name, value]) =>
            value !== undefined && (
              <input key={name} name={name} type="hidden" value={value} />
            )
        )}
        <LiveFilter values={values} />
      </form>
    )
  }
}