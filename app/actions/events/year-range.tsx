import { css, type Handle, type RemixNode } from "remix/component"

import { type EventListView } from "../../data/event-list.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { IconX } from "../../ui/public/icon-x/component.tsx"
import { hrefToChangedEvents, isYear } from "./events-view.ts"

type Props = {
  /** The button that uses the range. */
  children: RemixNode
  /** The id of what says that a year cannot be read. */
  errorId?: string
  /** The events are narrowed down by it. */
  isOn: boolean
  values: { fromYear: string; toYear: string }
  view: EventListView
}

const rangeStyle = css({
  display: "flex",
  // The button is as high as the frame, higher on a phone.
  alignItems: "stretch",
  gap: "var(--space-2)",
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 0,
  "@media (width < 48rem)": { flex: "1 1 100%" },
})

/* One frame, because the two years are one range. */
const frameStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-1)",
  minHeight: "40px",
  paddingLeft: "11px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--bg-surface-raised)",
  "& > label": { whiteSpace: "nowrap" },
  "& > input": {
    appearance: "none",
    flex: "1 1 48px",
    width: "48px",
    minWidth: "40px",
    height: "28px",
    margin: 0,
    padding: "0 var(--space-1)",
    border: 0,
    borderBottom: "1px solid var(--border-strong)",
    borderRadius: 0,
    backgroundColor: "transparent",
    color: "var(--text-primary)",
    font: "inherit",
    fontVariantNumeric: "tabular-nums",
    textAlign: "center",
  },
  "&[data-is-on]": {
    borderColor: "var(--accent-solid)",
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
    "& > input": {
      borderColor: "var(--accent-solid)",
      color: "inherit",
      fontWeight: 600,
    },
  },
  '&:has([aria-invalid="true"])': {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
    color: "var(--danger-text)",
  },
  // The place of the cross is there without it too, so that nothing moves.
  "& > :last-child": {
    display: "inline-flex",
    flex: "none",
    alignItems: "center",
    justifyContent: "center",
    width: "34px",
    height: "38px",
    color: "inherit",
  },
  "@media (width < 48rem)": {
    flex: "1 1 auto",
    minHeight: "44px",
    "& > input": {
      flexBasis: "39px",
      width: "39px",
      minWidth: "39px",
      padding: 0,
    },
    "& > :last-child": { height: "42px" },
  },
  // Safari on iOS zooms the page to a control with a smaller type.
  "@media (pointer: coarse)": { "& > input": { fontSize: "1rem" } },
})

const YEARS = [
  { label: "Roky od", name: "fromYear", spokenLabel: undefined },
  { label: "do", name: "toYear", spokenLabel: "Rok do" },
] as const

/** The first and the last year of a range, of which one is enough (15s). */
export function YearRange(handle: Handle<Props>) {
  return () => {
    const { children, errorId, isOn, values, view } = handle.props
    const invalid =
      errorId === undefined
        ? undefined
        : YEARS.find(({ name }) => values[name] !== "" && !isYear(values[name]))
    return (
      <fieldset mix={rangeStyle}>
        <legend mix={hiddenTextStyle}>Rozsah let</legend>
        <div data-is-on={isOn ? "" : undefined} mix={frameStyle}>
          {YEARS.map(({ label, name, spokenLabel }) => {
            const id = `${name}-${handle.id}`
            const isInvalid = invalid?.name === name
            return (
              <>
                <label for={id}>{label}</label>
                <input
                  aria-describedby={isInvalid ? errorId : undefined}
                  aria-invalid={isInvalid ? "true" : undefined}
                  aria-label={spokenLabel}
                  autocomplete="off"
                  autofocus={isInvalid}
                  defaultValue={values[name]}
                  id={id}
                  inputmode="numeric"
                  maxlength={4}
                  name={name}
                  type="text"
                />
              </>
            )
          })}
          {isOn ? (
            <a
              aria-label="Zrušit rozsah let"
              data-filter-focus="fromYear"
              data-rmx-reset-focus="manual"
              data-rmx-reset-scroll="manual"
              href={hrefToChangedEvents(view, { fromYear: null, toYear: null })}
            >
              <IconX size={14} />
            </a>
          ) : (
            <span />
          )}
        </div>
        {children}
      </fieldset>
    )
  }
}