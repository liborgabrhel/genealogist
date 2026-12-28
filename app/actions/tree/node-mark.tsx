import { css, type Handle } from "remix/component"

import { type Mark } from "./find-marks.ts"

type Props = { mark: Mark }

/* One is full and the other hollow, which is seen where nobody reads the sign in it (11aa). */
const markStyle = css({
  display: "inline-flex",
  flex: "none",
  // In a small tree it is what somebody looks for, so on the screen it is never under 14 px.
  width: "max(18px, 14px / var(--tree-scale, 1))",
  aspectRatio: 1,
  borderRadius: "var(--radius-round)",
  // Seen only in forced colours, which leave out the backgrounds and the shadows.
  outline: "1px solid transparent",
  outlineOffset: "-1px",
  '&[data-mark="parentless"]': {
    backgroundColor: "var(--text-secondary)",
    color: "var(--text-inverse)",
  },
  '&[data-mark="incomplete"]': {
    backgroundColor: "var(--bg-surface-raised)",
    color: "var(--warning-strong)",
    boxShadow:
      "inset 0 0 0 max(2px, 1.75px / var(--tree-scale, 1)) var(--warning-strong)",
  },
})

/** A line that ends at a bar over it, and the dots of what is left out. */
const SIGNS: Record<Mark, string> = {
  incomplete: "M5.5 9h.01M9 9h.01M12.5 9h.01",
  parentless: "M5 5.5h8M9 5.5V13",
}

/** What the archive does not know about somebody, for the eye alone: a word beside it says the same. */
export function NodeMark(handle: Handle<Props>) {
  return () => {
    const { mark } = handle.props
    return (
      <span aria-hidden="true" data-mark={mark} mix={markStyle}>
        <svg
          fill="none"
          focusable="false"
          height="100%"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.2"
          viewBox="0 0 18 18"
          width="100%"
        >
          <path d={SIGNS[mark]} />
        </svg>
      </span>
    )
  }
}