import { css, type Handle, type RemixNode } from "remix/component"

import { describeDate } from "../../utils/describe-date.ts"
import { type DateSpan } from "../../utils/public/date-text.ts"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"

type Props = {
  /** What else is said of the date, in a `<small>`. */
  children?: RemixNode
  date: DateSpan
}

const dateStyle = css({
  gridColumn: 2,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 var(--space-2)",
  "& > b": { fontWeight: 600 },
  "& > small": { color: "var(--text-muted)", font: "var(--type-detail)" },
  "[data-is-doubtful] > & > :is(b, [data-is-doubt])": {
    color: "var(--warning-strong)",
  },
  "@container (width >= 480px)": {
    gridArea: "1 / 1",
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "flex-end",
    paddingTop: "1px",
    textAlign: "right",
    "[data-has-cards] > * > &": { paddingTop: "14px" },
  },
})

/** When the event of a `TimelineEntry` happened, with what nobody knows of it in a word (15b). */
export function TimelineDate(handle: Handle<Props>) {
  return () => {
    const { children, date } = handle.props
    const { doubt, spoken, text } = describeDate(date)
    return (
      <div mix={dateStyle}>
        <b>
          {spoken === undefined ? (
            text
          ) : (
            <>
              <span aria-hidden="true">{text}</span>
              <span mix={hiddenTextStyle}>{spoken}</span>
            </>
          )}
        </b>
        {doubt !== undefined && (
          <small aria-hidden="true" data-is-doubt="">
            {doubt}
          </small>
        )}
        {children}
      </div>
    )
  }
}