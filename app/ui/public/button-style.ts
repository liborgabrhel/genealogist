import { css } from "remix/component"

export type ButtonLook = {
  /** 32, 40 or 48 px high. */
  size?: "small" | "medium" | "large"
  /**
   * A page has one `primary`, or a `failure` when it says what went wrong (10c) or asks whether to
   * give something up (12h). `danger` is for deleting.
   */
  variant?: "primary" | "secondary" | "quiet" | "danger" | "failure"
}

/** What `buttonStyle` reads, for every element drawn as a button. */
export function buttonAttributes({
  size = "medium",
  variant = "secondary",
}: ButtonLook) {
  return { "data-size": size, "data-variant": variant }
}

/**
 * The buttons of 02a. A variant sets the colours of each state, the button reads them. The states
 * stand in the order in which a later one wins.
 */
export const buttonStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--space-2)",
  border: "1px solid var(--button-line)",
  borderRadius: "var(--radius-button)",
  backgroundColor: "var(--button-fill)",
  color: "var(--button-text)",
  cursor: "pointer",
  textDecoration: "none",
  whiteSpace: "nowrap",

  '&[data-size="small"]': {
    minHeight: "32px",
    padding: "0 10px",
    font: "var(--type-button-small)",
  },
  '&[data-size="medium"]': {
    minHeight: "40px",
    padding: "0 16px",
    font: "var(--type-button)",
  },
  '&[data-size="large"]': {
    minHeight: "48px",
    padding: "0 20px",
    font: "var(--type-button-large)",
  },

  '&[data-variant="primary"]': {
    "--button-fill": "var(--accent-solid)",
    "--button-line": "transparent",
    "--button-text": "var(--text-inverse)",
    "&:hover": { "--button-fill": "var(--accent-hover)" },
    "&:active": { "--button-fill": "var(--accent-pressed)" },
    "&:disabled": {
      "--button-fill": "var(--accent-subtle)",
      "--button-line": "var(--accent-line)",
      "--button-text": "var(--accent-text)",
    },
    '&[aria-busy="true"]': { "--button-fill": "var(--accent-solid)" },
  },
  '&[data-variant="secondary"]': {
    "--button-fill": "var(--bg-surface-raised)",
    "--button-line": "var(--border-default)",
    "--button-text": "var(--text-secondary)",
    "&:hover": {
      "--button-fill": "var(--bg-canvas)",
      "--button-line": "var(--border-strong)",
      "--button-text": "var(--text-primary)",
    },
    "&:active": { "--button-fill": "var(--bg-subtle)" },
    "&:disabled": {
      "--button-fill": "var(--bg-canvas)",
      "--button-line": "var(--border-default)",
      "--button-text": "var(--text-muted)",
    },
    '&[aria-disabled="true"]': {
      "--button-fill": "transparent",
      "--button-line": "var(--border-default)",
      "--button-text": "var(--text-muted)",
    },
    '&[aria-busy="true"]': {
      "--button-fill": "var(--bg-surface-raised)",
      "--button-line": "var(--border-default)",
      "--button-text": "var(--text-muted)",
    },
    '[data-form-notice][data-tone="warning"] &:not(:hover)': {
      "--button-line": "var(--warning-line)",
    },
    '[data-timeline-actions][data-tone="warning"] &:not(:hover)': {
      "--button-line": "var(--warning-line)",
      "--button-text": "var(--warning-text)",
    },
  },
  '&[data-variant="quiet"]': {
    "--button-fill": "transparent",
    "--button-line": "transparent",
    "--button-text": "var(--accent-hover)",
    "&:hover": {
      "--button-fill": "var(--accent-tint)",
      "--button-text": "var(--accent-text)",
    },
    "&:active": { "--button-fill": "var(--accent-subtle)" },
    "&:disabled": {
      "--button-fill": "transparent",
      "--button-line": "var(--border-default)",
      "--button-text": "var(--text-muted)",
    },
    '&[aria-busy="true"]': {
      "--button-fill": "transparent",
      "--button-text": "var(--text-muted)",
    },
    // On the tint of a card that waits for something, where only the line under it says it is a button.
    '[data-timeline-actions][data-tone="warning"] &': {
      "--button-text": "var(--warning-text)",
      paddingInline: "var(--space-1)",
      textDecoration: "underline",
      textUnderlineOffset: "3px",
      "&:hover": {
        "--button-fill": "transparent",
        "--button-text": "var(--text-primary)",
      },
    },
  },
  '&[data-variant="danger"]': {
    "--button-fill": "transparent",
    "--button-line": "var(--danger-line)",
    "--button-text": "var(--danger)",
    "&:hover": {
      "--button-fill": "var(--danger-tint)",
      "--button-line": "var(--danger)",
      "--button-text": "var(--danger-text)",
    },
    "&:focus-visible": { "--button-line": "var(--danger)" },
    "&:active": {
      "--button-fill": "var(--danger)",
      "--button-text": "var(--text-inverse)",
    },
    "&:disabled": {
      "--button-fill": "transparent",
      "--button-line": "var(--danger-line)",
      "--button-text": "var(--text-muted)",
    },
    '&[aria-busy="true"]': {
      "--button-fill": "var(--danger)",
      "--button-line": "transparent",
      "--button-text": "var(--text-inverse)",
    },
  },

  '&[data-variant="failure"]': {
    "--button-fill": "var(--danger)",
    "--button-line": "transparent",
    "--button-text": "var(--text-inverse)",
    "&:hover": { "--button-fill": "var(--danger-pressed)" },
  },

  // Beside a field that is as high (12n), and as high as a finger needs among sentences (14n) and at
  // the foot of a record (13h), in the panel beside a tree (11m), over the tree (02j) and on a card of a
  // timeline (15r).
  "@media (width < 48rem)": {
    ":is([data-page-actions], [data-form-notice], [data-record-foot], [data-side-panel], [data-tree-controls], [data-timeline-actions]) &":
      {
        minHeight: "44px",
      },
    "[data-form-notice] &": { whiteSpace: "normal" },
  },

  "&:disabled": { borderStyle: "dashed", cursor: "not-allowed" },
  // It has nothing to do just now, and keeps the focus until it has (02j).
  '&[aria-disabled="true"]': { borderStyle: "dashed", cursor: "default" },
  '&[aria-busy="true"]': { cursor: "progress" },
})