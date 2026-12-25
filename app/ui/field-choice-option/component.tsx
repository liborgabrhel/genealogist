import { css, type Handle, type RemixNode } from "remix/component"

import { FieldChoice } from "../field-choice/component.tsx"

type Props = {
  /** An icon and a word. */
  children: RemixNode
  value: string
}

const optionStyle = css({
  position: "relative",
  display: "flex",
  // All as wide as each other, until a longer word takes more from the rest.
  flex: "1 1 0",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--space-1)",
  minWidth: "max-content",
  minHeight: "36px",
  padding: "0 4px",
  border: "1px solid transparent",
  borderRadius: "calc(var(--radius-field) - 2px)",
  color: "var(--text-secondary)",
  cursor: "pointer",
  font: "var(--type-body)",
  whiteSpace: "nowrap",
  "@media (width < 48rem)": { minHeight: "44px" },
  "&:hover": {
    backgroundColor: "var(--bg-subtle)",
    color: "var(--text-primary)",
  },
  "&:has(:checked)": {
    borderColor: "var(--accent-solid)",
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
  },
  "&:has(:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "1px",
  },
  // Forced colours draw every border alike and leave out the fill.
  "@media (forced-colors: active)": {
    "&:has(:checked)": {
      backgroundColor: "Highlight",
      color: "HighlightText",
      forcedColorAdjust: "none",
    },
  },
})

/* Over the whole option rather than hidden, so that a finger of a screen reader finds it. */
const radioStyle = css({
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  margin: 0,
  opacity: 0,
  cursor: "inherit",
})

/** One of the options of a `FieldChoice`. */
export function FieldChoiceOption(handle: Handle<Props>) {
  return () => {
    const { children, value } = handle.props
    const { defaultValue, name } = handle.context.get(FieldChoice)
    return (
      <label mix={optionStyle}>
        <input
          type="radio"
          name={name}
          value={value}
          defaultChecked={value === defaultValue}
          mix={radioStyle}
        />
        {children}
      </label>
    )
  }
}