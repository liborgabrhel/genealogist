import { css } from "remix/component"

/** A label, its control and its errors under each other. */
export const fieldStyle = css({
  display: "grid",
  gridAutoFlow: "row",
  gap: "var(--space-1)",
  justifyItems: "start",
  width: "100%",
})

export const controlStyle = css({
  padding: "var(--space-2)",
  borderRadius: "var(--radius-field)",
  width: "100%",
  resize: "none",
})