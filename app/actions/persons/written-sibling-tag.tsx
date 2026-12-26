import { css, type Handle } from "remix/component"

import { type SiblingVerdict } from "./written-sibling.ts"

type Props = { verdict: SiblingVerdict }

const TEXTS: Record<SiblingVerdict, string> = {
  doubtful: "podle rodičů nevlastní",
  redundant: "také podle rodičů",
}

const tagStyle = css({
  flex: "none",
  padding: "0 var(--space-2)",
  border: "1px solid var(--border-strong)",
  borderRadius: "var(--radius-round)",
  color: "var(--text-secondary)",
  font: "var(--type-button-small)",
  '&[data-verdict="doubtful"]': {
    borderColor: "var(--warning)",
    color: "var(--warning-strong)",
  },
})

/** Beside the name of a sibling who is written down, what the parents say of it (14s, 14aa). */
export function WrittenSiblingTag(handle: Handle<Props>) {
  return () => {
    const { verdict } = handle.props
    return (
      <span data-verdict={verdict} mix={tagStyle}>
        {TEXTS[verdict]}
      </span>
    )
  }
}