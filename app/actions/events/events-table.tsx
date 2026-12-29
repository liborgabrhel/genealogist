import { css, type Handle } from "remix/component"

import { type ListedEvent } from "../../data/event-list.server.ts"
import { IconPencil } from "../../ui/icon-pencil/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { SortLink } from "../../ui/sort-link/component.tsx"
import { describeDate } from "../../utils/describe-date.ts"
import { isDateUnknown } from "../../utils/partial-date.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { toEventLinkId } from "../persons/event-link-id.ts"
import { EventsPagination } from "./events-pagination.tsx"
import {
  type ShownEvents,
  type EventsView,
  hrefToArchiveEvent,
  hrefToChangedEvents,
  hrefToDateField,
} from "./events-view.ts"
import { writeListedTitle } from "./listed-event-title.ts"

type Column = {
  label: string
  /** Of a column the list can be sorted by, and what that does from the first and from the last. */
  sort?: EventsView["sort"]
  outcomes?: [ascending: string, descending: string]
}

const BY_LETTERS: Column["outcomes"] = [
  "seřadit od A do Z",
  "seřadit od Z do A",
]

const COLUMNS: Column[] = [
  {
    label: "Datum",
    sort: "date",
    outcomes: ["seřadit od nejstarší", "seřadit od nejnovější"],
  },
  { label: "Typ", sort: "type", outcomes: BY_LETTERS },
  { label: "Název a osoby" },
  { label: "Místo", sort: "place", outcomes: BY_LETTERS },
  { label: "Upravit" },
]

const SHOWN_NAMES = 3

/* The columns fit from 720 px up; a narrower list has the same cells stacked in each row (15v). */
const listStyle = css({
  containerType: "inline-size",
  // The link over each row would show through a dialog and a message.
  isolation: "isolate",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-card)",
  backgroundColor: "var(--bg-surface)",
  overflow: "clip",
})

const blockStyle = css({ display: "block" })

const GRID = {
  display: "grid",
  gridTemplateColumns:
    "128px 128px minmax(200px, 1fr) minmax(110px, 200px) 64px",
  alignItems: "center",
  gap: "var(--space-3)",
}

const headStyle = css({
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "0 14px",
  padding: "0 var(--space-3)",
  backgroundColor: "var(--bg-subtle)",
  color: "var(--text-secondary)",
  font: "var(--type-group)",
  letterSpacing: "0.1em",
  textAlign: "left",
  textTransform: "uppercase",
  "& > *": { padding: 0, font: "inherit" },
  "& > td": {
    font: "var(--type-hint)",
    letterSpacing: "normal",
    textTransform: "none",
  },
  // Out of sight and still there, so that each cell has its heading for a screen reader.
  "@container (width < 720px)": {
    "& > th:not(:has(a))": {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clipPath: "inset(50%)",
    },
  },
  "@container (width >= 720px)": {
    ...GRID,
    minHeight: "40px",
    padding: "0 18px",
    "& > td": { display: "none" },
    "& > th:last-child": { textAlign: "center" },
  },
})

const rowStyle = css({
  position: "relative",
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-1) var(--space-3)",
  minHeight: "44px",
  padding: "10px var(--space-3) var(--space-3)",
  borderTop: "1px solid var(--bg-inset)",
  color: "var(--text-secondary)",
  font: "var(--type-body)",
  "&[data-is-date-missing]": { backgroundColor: "var(--warning-tint)" },
  "&[data-is-new]": { boxShadow: "inset 0 0 0 2px var(--accent-solid)" },
  "&:has(a:hover)": { backgroundColor: "var(--bg-inset)" },
  "&:has(a:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "-3px",
  },
  "& > td": { minWidth: 0, padding: 0, overflowWrap: "anywhere" },
  "@container (width >= 720px)": { ...GRID, padding: "10px 18px" },
})

const dateStyle = css({
  color: "var(--text-primary)",
  fontVariantNumeric: "tabular-nums",
  "& > b": { fontWeight: 600 },
  "& > small": { color: "var(--text-muted)", font: "var(--type-detail)" },
  "&[data-is-doubtful], &[data-is-doubtful] > small": {
    color: "var(--warning-strong)",
  },
  "& > [data-is-new]": {
    color: "var(--accent-text)",
    font: "var(--type-button-small)",
  },
  "@container (width >= 720px)": {
    "& > small, & > [data-is-new]": { display: "block" },
  },
})

const subjectStyle = css({
  flex: "1 1 100%",
  "& > b": {
    display: "block",
    color: "var(--text-primary)",
    fontWeight: 600,
  },
  "& > [data-is-label]": { color: "var(--text-muted)" },
})

const placeStyle = css({
  "&[data-is-missing]": { color: "var(--text-muted)" },
})

const editStyle = css({
  display: "flex",
  marginLeft: "auto",
  "& > a": {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    color: "var(--accent-hover)",
    font: "var(--type-label)",
    textDecoration: "none",
    whiteSpace: "nowrap",
    // The whole row can be pressed, and it has the ring too.
    "&::after": { content: '""', position: "absolute", inset: 0 },
    "&:focus-visible": { outline: "none" },
  },
  "@container (width >= 720px)": {
    justifyContent: "center",
    marginLeft: 0,
    "& > a": { width: "36px" },
    // The head of the column says it.
    "& [data-is-word]": {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clipPath: "inset(50%)",
    },
  },
})

type Props = {
  events: ShownEvents
  /** The event the address leads to. */
  focusedId?: string
}

/**
 * The same events as on the timeline, one on a row that leads to its form (15v). The roles are written down,
 * because a browser forgets that a table is one once it is not displayed as one.
 */
export function EventsTable(handle: Handle<Props>) {
  return () => {
    const { events, focusedId } = handle.props
    const { rows, view } = events
    return (
      <div mix={listStyle}>
        <table aria-label="Události" mix={blockStyle} role="table">
          <thead mix={blockStyle} role="rowgroup">
            <tr mix={headStyle} role="row">
              <td aria-hidden="true">Řadit</td>
              {COLUMNS.map((column) => renderColumn(column, view))}
            </tr>
          </thead>
          <tbody mix={blockStyle} role="rowgroup">
            {rows.map((event) =>
              renderEvent(event, view, event.id === focusedId)
            )}
          </tbody>
        </table>
        <EventsPagination events={events} />
      </div>
    )
  }
}

function renderColumn({ label, outcomes, sort }: Column, view: EventsView) {
  const isCurrent = view.sort === sort
  const isDescending = isCurrent && !view.isDescending
  const direction = view.isDescending ? "descending" : "ascending"
  return (
    <th
      aria-sort={isCurrent ? direction : undefined}
      key={label}
      role="columnheader"
      scope="col"
    >
      {sort === undefined ? (
        label
      ) : (
        <SortLink
          direction={isCurrent ? direction : undefined}
          href={hrefToChangedEvents(view, { isDescending, sort })}
          outcome={outcomes![isDescending ? 1 : 0]}
        >
          {label}
        </SortLink>
      )}
    </th>
  )
}

function renderEvent(event: ListedEvent, view: EventsView, isFocused: boolean) {
  const { date, id, isLeftUndated, place, type } = event
  const { doubt, spoken, text } = describeDate(date)
  const isMissing = isDateUnknown(date) && !isLeftUndated
  return (
    <tr
      data-is-date-missing={isMissing ? "" : undefined}
      data-is-new={view.entry?.after === id ? "" : undefined}
      data-pressable=""
      data-rmx-key={id}
      key={id}
      mix={rowStyle}
      role="row"
    >
      <td
        data-is-doubtful={
          isMissing || (doubt !== undefined && !isLeftUndated) ? "" : undefined
        }
        mix={dateStyle}
        role="cell"
      >
        <b>
          {spoken === undefined ? (
            text
          ) : (
            <>
              <span aria-hidden="true">{text}</span>
              <span mix={hiddenTextStyle}>{spoken}</span>
            </>
          )}
        </b>{" "}
        {isLeftUndated ? (
          <small>datum ponecháno neznámé</small>
        ) : (
          doubt !== undefined && <small aria-hidden="true">{doubt}</small>
        )}{" "}
        {view.entry?.after === id && (
          <span data-is-new="">naposledy přidáno</span>
        )}
      </td>
      <td role="cell">{type.name}</td>
      <td mix={subjectStyle} role="cell">
        {renderSubject(event)}
      </td>
      <td
        data-is-missing={place === null ? "" : undefined}
        mix={placeStyle}
        role="cell"
      >
        {place ?? "místo neuvedeno"}
      </td>
      <td mix={editStyle} role="cell">
        <a
          autofocus={isFocused}
          data-next-focus={toEventLinkId(id)}
          data-rmx-reset-scroll="manual"
          href={
            isMissing ? hrefToDateField(id, view) : hrefToArchiveEvent(id, view)
          }
          id={toEventLinkId(id)}
        >
          <IconPencil size={15} />
          <span data-is-word="">Upravit</span>
          {/* Of several events of one type only the date tells which it is. */}
          <span mix={hiddenTextStyle}>
            {` událost: ${writeListedTitle(event)}, ${spoken ?? text}`}
          </span>
        </a>
      </td>
    </tr>
  )
}

/** The name of the event, and whose it is. Those it is only related to are on the timeline. */
function renderSubject({ name, owners, related, unplaced }: ListedEvent) {
  const isOnlyUnplaced =
    owners.length === 0 && related.length === 0 && unplaced.length > 0
  const people = isOnlyUnplaced ? unplaced : owners
  const others = people.length - SHOWN_NAMES
  return (
    <>
      {name !== null && <b>{name}</b>}
      {isOnlyUnplaced && <span data-is-label="">bez zařazení: </span>}
      {people.length === 0 ? (
        <span data-is-label="">
          {related.length > 0
            ? "neuvedeno, čí je to událost"
            : "bez připojených osob"}
        </span>
      ) : (
        people
          .slice(0, SHOWN_NAMES)
          .map(({ first_name, last_name, role }) =>
            writePersonName(first_name, last_name, role ?? undefined)
          )
          .join(", ")
      )}
      {others > 0 && ` a ${writeCount(others, ["další", "další", "dalších"])}`}
    </>
  )
}