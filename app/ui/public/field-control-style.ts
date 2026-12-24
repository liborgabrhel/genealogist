import { css } from "remix/component"

/*
 * The control of 02b. A field the browser refused looks as one the server did. The states stand in
 * the order in which a later one wins.
 */
const CONTROL = {
  width: "100%",
  minWidth: 0,
  margin: 0,
  padding: "9px 11px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--bg-surface-raised)",
  color: "var(--text-primary)",
  font: "var(--type-body)",
  "&::placeholder": { color: "var(--text-muted)", opacity: 1 },
  // Safari on iOS zooms the page to a control with a smaller type.
  "@media (pointer: coarse)": { fontSize: "1rem" },
  '&[aria-invalid="true"]': {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
  "&:user-invalid": {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
  "&:focus-visible": {
    borderColor: "var(--focus-ring)",
    boxShadow: "0 0 0 3px var(--focus-halo)",
    // Drawn only in forced colours, which leave out the shadow.
    outline: "2px solid transparent",
  },
  "&:disabled": {
    borderStyle: "dashed",
    backgroundColor: "var(--bg-inset)",
    cursor: "not-allowed",
  },
}

export const inputStyle = css({
  ...CONTROL,
  '&[type="file"]': { padding: "4px 11px 4px 4px" },
  '&[type="file"]:enabled': { cursor: "pointer" },
  "&::file-selector-button": {
    minHeight: "32px",
    marginInlineEnd: "var(--space-3)",
    padding: "0 10px",
    border: "1px solid var(--border-default)",
    borderRadius: "var(--radius-field)",
    backgroundColor: "var(--bg-surface)",
    color: "var(--text-secondary)",
    cursor: "inherit",
    font: "var(--type-button-small)",
  },
  "&:enabled:hover::file-selector-button": {
    borderColor: "var(--border-strong)",
    color: "var(--text-primary)",
  },
})

export const selectStyle = css({
  ...CONTROL,
  gridArea: "1 / 1",
  "&:not([multiple])": {
    appearance: "none",
    paddingInlineEnd: "36px",
    textOverflow: "ellipsis",
  },
  "&:not([multiple]):enabled": { cursor: "pointer" },
  // The options scroll through the padding, so one below them shows a piece of the next option.
  "&[multiple]": { paddingBlock: "4px 0" },
})

export const textAreaStyle = css({
  ...CONTROL,
  // Grows with what is written in it.
  fieldSizing: "content",
  minHeight: "calc(4lh + 20px)",
  maxHeight: "calc(20lh + 20px)",
  resize: "vertical",
})