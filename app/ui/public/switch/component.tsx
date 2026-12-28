import { css, type Handle, type Props as ElementProps } from "remix/component"

import { choiceStyle } from "../choice-style.ts"
import { onStyles, trackStyles } from "../switch-track.ts"

const trackStyle = css({
  ...trackStyles,
  appearance: "none",
  "&:checked": onStyles,
  "&:disabled": { opacity: 0.5 },
})

/** Something that is on or off (02a), named by its children. It is sent as a checkbox is. */
export function Switch(
  handle: Handle<Omit<ElementProps<"input">, "class" | "mix" | "role" | "type">>
) {
  return () => {
    const { children, ...attributes } = handle.props
    return (
      <label mix={choiceStyle}>
        <input {...attributes} mix={trackStyle} role="switch" type="checkbox" />
        {children}
      </label>
    )
  }
}