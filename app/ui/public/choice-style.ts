import { css } from "remix/component"

/** The label around a `Checkbox` or a `Switch` and its words, which can be pressed too. */
export const choiceStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifySelf: "start",
  gap: "var(--space-2)",
  color: "var(--text-secondary)",
  cursor: "pointer",
  font: "var(--type-hint)",
  "&:has(:disabled)": { color: "var(--text-muted)", cursor: "not-allowed" },
  "@media (pointer: coarse)": { minHeight: "44px" },
})