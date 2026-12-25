import { css } from "remix/component"

/** A text only a screen reader reads. */
export const hiddenTextStyle = css({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
})