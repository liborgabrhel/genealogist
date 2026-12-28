import { css } from "remix/component"

/*
 * A text field in a box with something beside it: the magnifier of a search, whose press goes to the field
 * (02c), or the arrow of a menu (02m). The menu of the field hangs from it.
 */
export const boxStyle = css({
  anchorName: "--menu-field",
  display: "flex",
  alignItems: "center",
  minWidth: 0,
  minHeight: "42px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--bg-surface-raised)",
  color: "var(--text-primary)",
  cursor: "text",
  // The room `placeMenu()` asks for, and what it keeps from the field and the edge.
  scrollMarginBottom: "calc(196px + var(--covered, 0px))",
  "@media (width < 48rem)": { minHeight: "44px" },
  "&[data-needs-script]": {
    "@media (scripting: none)": { display: "none" },
  },
  "&:has(> svg)": {
    "--box-inset": "0px",
    gap: "10px",
    paddingLeft: "10px",
    "@media (width < 48rem)": { gap: "14px", paddingLeft: "14px" },
  },
  "& > svg": { flex: "none", color: "var(--text-muted)" },
  "&:has([aria-invalid])": {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
  "&:has([required]:user-invalid)": {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
  "&:has(> input:focus-visible)": {
    borderColor: "var(--focus-ring)",
    boxShadow: "0 0 0 3px var(--focus-halo)",
    // Drawn only in forced colours, which leave out the shadow.
    outline: "2px solid transparent",
  },
})

export const boxInputStyle = css({
  flex: 1,
  minWidth: 0,
  height: "40px",
  margin: 0,
  padding: "0 10px 0 var(--box-inset, 11px)",
  border: 0,
  backgroundColor: "transparent",
  color: "inherit",
  font: "var(--type-body)",
  textOverflow: "ellipsis",
  "&::placeholder": { color: "var(--text-muted)", opacity: 1 },
  "&:focus-visible": { outline: "none" },
  "@media (width < 48rem)": { height: "42px" },
  // Safari on iOS zooms the page to a control with a smaller type.
  "@media (pointer: coarse)": { fontSize: "1rem" },
})