import { css, type Handle, type RemixNode } from "remix/component"

import { type EventRole } from "../../data/event-columns.ts"
import { describeDate } from "../../utils/describe-date.ts"
import { hasYear, isDateUnknown } from "../../utils/partial-date.ts"
import { type DateSpan } from "../../utils/public/date-text.ts"

type Props = {
  /** Its `TimelineDate`, its `TimelineTexts` and what can be done with it. */
  children: RemixNode
  date: DateSpan
  /** By what the entry is told from the others when the page is drawn again. */
  entryId: string
  /** Nobody looks for the date any more, so nothing about it is a warning (15r). */
  isLeftUndated?: boolean
  /** It has just been written, and is looked for among the others (15w). */
  isNew?: boolean
  /** Whose the event is, by the shape of the point; `null` when nobody has said. */
  role: EventRole | null
}

/*
 * The shape of the point says whose the event is and only the colour whether its date is certain; both
 * are said in a word too (13e). The date is over the name, and beside it from 480 px up. The way to the
 * form stands in a column of its own, and in the narrow shape it takes no room from the name (15j).
 */
const entryStyle = css({
  "--point-fill": "var(--text-faint)",
  "--point-line": "var(--text-faint)",
  position: "relative",
  display: "grid",
  gridTemplateColumns: "11px minmax(0, 1fr) auto",
  gap: "0 14px",
  paddingBottom: "20px",
  "&[data-is-doubtful]": {
    "--point-fill": "var(--warning)",
    "--point-line": "var(--warning)",
  },
  '&:not([data-role="own"])': { "--point-fill": "transparent" },
  "&::before": {
    content: '""',
    gridArea: "1 / 1",
    boxSizing: "border-box",
    width: "11px",
    height: "11px",
    marginTop: "6px",
    border: "2px solid var(--point-line)",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--point-fill)",
  },
  '&[data-role="unstated"]::before': { borderStyle: "dashed" },
  "&::after": {
    content: '""',
    gridColumn: 1,
    gridRow: "1 / span 2",
    justifySelf: "center",
    margin: "21px 0 -22px",
    borderLeft: "1.5px solid var(--border-strong)",
  },
  "[data-has-cards] > &": { paddingBottom: "var(--space-4)" },
  "[data-has-cards] > &::after": { marginBottom: "-18px" },
  "&:last-child": { paddingBottom: 0 },
  "&:last-child::after": { display: "none" },
  // Nobody knows that it came last.
  "&:has(+ [data-is-undated])::after": { borderLeftStyle: "dashed" },
  "@container (width >= 480px)": {
    gridTemplateColumns: "104px 11px minmax(0, 1fr) auto",
    gap: "0 var(--space-4)",
    "&::before, &::after": { gridArea: "1 / 2" },
    // On the first line of the text in the card.
    "[data-has-cards] > &:not(:last-child)": { paddingBottom: "10px" },
    "[data-has-cards] > &::before": { marginTop: "19px" },
    "[data-has-cards] > &::after": { margin: "34px 0 -25px" },
  },
})

/** One event on a `Timeline`. */
export function TimelineEntry(handle: Handle<Props>) {
  return () => {
    const { children, date, entryId, role } = handle.props
    const { isLeftUndated = false, isNew = false } = handle.props
    const isUndated = !hasYear(date)
    const isDoubtful =
      !isLeftUndated && (isUndated || describeDate(date).doubt !== undefined)
    const isDateMissing = isDateUnknown(date) && !isLeftUndated
    return (
      <li
        data-is-date-missing={isDateMissing ? "" : undefined}
        data-is-doubtful={isDoubtful ? "" : undefined}
        data-is-new={isNew ? "" : undefined}
        data-is-undated={isUndated ? "" : undefined}
        data-role={role ?? "unstated"}
        data-rmx-key={entryId}
        mix={entryStyle}
      >
        {children}
      </li>
    )
  }
}