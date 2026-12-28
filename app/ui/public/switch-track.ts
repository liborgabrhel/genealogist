import { type css } from "remix/component"

type Styles = Parameters<typeof css>[0]

/* The look of a switch (02a), for a checkbox and for a button that sends its form at once. */

export const trackStyles: Styles = {
  display: "grid",
  flex: "none",
  alignItems: "center",
  width: "38px",
  height: "22px",
  margin: 0,
  padding: "1px",
  // Seen only in forced colours, which leave out the backgrounds.
  border: "1px solid transparent",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--border-default)",
  cursor: "inherit",
  "&::before": {
    content: '""',
    width: "18px",
    height: "18px",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--bg-surface)",
    boxShadow: "var(--elev-1)",
  },
  "@media (forced-colors: active)": {
    "&::before": { backgroundColor: "ButtonText" },
  },
  "@media (prefers-reduced-motion: no-preference)": {
    transition: "background-color var(--motion-short) var(--ease-change)",
    "&::before": {
      transition: "translate var(--motion-short) var(--ease-change)",
    },
  },
}

export const onStyles: Styles = {
  backgroundColor: "var(--accent-solid)",
  "&::before": { translate: "16px" },
}