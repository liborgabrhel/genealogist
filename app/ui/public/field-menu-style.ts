import { css } from "remix/component"

/*
 * The menu of a field, which the choice of a person (12c) and a text with suggestions (02m) share.
 *
 * In the top layer, because the surface of a dialog would cut it off (12u). It hangs from the box of the
 * field, whose name `anchor-scope` around the two keeps to itself, and ends short of the edge of the
 * window or of what covers it, `--covered` high.
 */
export const menuStyle = css({
  "&:popover-open": { display: "flex" },
  flexDirection: "column",
  maxHeight: "328px",
  padding: 0,
  border: "1px solid var(--border-strong)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-3)",
  color: "var(--text-primary)",
  overflow: "hidden",
  // Without it the menu would lie in the corner of the window.
  "@supports (position-area: bottom)": {
    inset: "auto",
    positionAnchor: "--menu-field",
    positionArea: "bottom",
    width: "anchor-size(width)",
    maxHeight: "min(328px, 100% - 16px - var(--covered, 0px))",
    margin: "4px 0 0",
    '&[data-side="above"]': {
      positionArea: "top",
      maxHeight: "min(328px, 100% - 16px)",
      margin: "0 0 4px",
    },
  },
})

export const listboxStyle = css({
  display: "flex",
  flexDirection: "column",
  minHeight: 0,
})

/* Only these options scroll, so the offer under them stays in sight. */
export const listStyle = css({
  display: "flex",
  flexDirection: "column",
  minHeight: 0,
  padding: "5px",
  overflowY: "auto",
  overscrollBehavior: "contain",
  "&:empty": { display: "none" },
  // The notice has a space of its own under it.
  "[data-notice] + * > &": { paddingTop: 0 },
})

/** What every option has. Each menu adds how its own are laid out. */
export const OPTION = {
  display: "flex",
  flex: "none",
  minHeight: "44px",
  borderRadius: "var(--radius-field)",
  cursor: "pointer",
  "&:hover": { backgroundColor: "var(--bg-inset)" },
  "&[data-is-active]": {
    outline: "2px solid var(--accent-solid)",
    outlineOffset: "-2px",
    backgroundColor: "var(--accent-subtle)",
  },
}

export const chosenStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  gap: "var(--space-1)",
  minHeight: "24px",
  color: "var(--accent-text)",
  font: "var(--type-button-small)",
})

/* The last option, which takes what is typed in place of one that is there. */
export const offerStyle = css({
  flex: "none",
  padding: "5px",
  borderTop: "1px solid var(--border-default)",
  "& > [role=option]": {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minHeight: "44px",
    padding: "6px var(--space-2)",
    borderRadius: "var(--radius-field)",
    color: "var(--accent-hover)",
    cursor: "pointer",
    font: "var(--type-button)",
    overflowWrap: "anywhere",
    "& > svg": { flex: "none" },
    "& > span": { minWidth: 0 },
    "&:hover": { backgroundColor: "var(--bg-inset)" },
    "&[data-is-active]": {
      outline: "2px solid var(--accent-solid)",
      outlineOffset: "-2px",
      backgroundColor: "var(--accent-subtle)",
      color: "var(--accent-text)",
    },
  },
})

export const noticeStyle = css({
  display: "grid",
  gap: "2px",
  padding: "var(--space-3) 13px",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > strong": {
    color: "var(--text-primary)",
    font: "var(--type-button)",
  },
})