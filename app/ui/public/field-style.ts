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
  fontSize: "1rem",
  fontWeight: "var(--font-weight-regular)",
  borderRadius: "4px",
  width: "100%",
  resize: "none",
})