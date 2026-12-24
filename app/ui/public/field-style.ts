import { css } from "remix/component"

/** A label, its control and its errors under each other. */
export const fieldStyle = css({
  display: "grid",
  gridAutoFlow: "row",
  gap: "4px",
  justifyItems: "start",
  width: "100%",
})

export const controlStyle = css({
  padding: "10px",
  borderRadius: "var(--radius-field)",
  width: "100%",
  resize: "none",
})