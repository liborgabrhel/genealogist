import { css, type Handle, type RemixNode } from "remix/component"

import { FieldTiles } from "../field-tiles/component.tsx"

type Props = {
  /** The name in a `<strong>`, then what explains it in a `<small>`. */
  children: RemixNode
  /** It cannot be chosen, which its `<small>` says. Why, says the hint of the `Field`. */
  isDisabled?: boolean
  /** Takes the focus when the form opens, without being chosen. */
  isFocused?: boolean
  value: string
}

const tileStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: "var(--space-2)",
  minWidth: 0,
  minHeight: "60px",
  padding: "var(--space-2) 10px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-surface-raised)",
  cursor: "pointer",
  "&:hover": { backgroundColor: "var(--bg-subtle)" },
  '[aria-invalid="true"] > &': {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
  "&:has(:checked)": {
    borderColor: "var(--accent-solid)",
    backgroundColor: "var(--accent-subtle)",
  },
  "&:has(:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "1px",
  },
  "& > input": {
    flex: "none",
    width: "16px",
    height: "16px",
    margin: "3px 0 0",
    accentColor: "var(--accent-solid)",
    cursor: "inherit",
    "&:focus-visible": { outline: "none" },
  },
  "& > span": {
    display: "grid",
    minWidth: 0,
    overflowWrap: "anywhere",
  },
  "& strong": { color: "var(--text-primary)", font: "var(--type-button)" },
  "& small": { color: "var(--text-muted)", font: "var(--type-detail)" },
  "&:has(:checked) :is(strong, small)": { color: "var(--accent-text)" },
  "&:has(:disabled)": {
    borderStyle: "dashed",
    backgroundColor: "var(--bg-inset)",
    cursor: "default",
    "& strong": { color: "var(--text-muted)" },
  },
})

/** One of the options of `FieldTiles`. */
export function FieldTile(handle: Handle<Props>) {
  return () => {
    const { children, isDisabled, isFocused, value } = handle.props
    const { defaultValue, isRequired, name } = handle.context.get(FieldTiles)
    return (
      <label mix={tileStyle}>
        <input
          type="radio"
          name={name}
          value={value}
          autofocus={isFocused}
          defaultChecked={value === defaultValue}
          disabled={isDisabled}
          required={isRequired}
        />
        <span>{children}</span>
      </label>
    )
  }
}