import { css, type Handle, type Props as ElementProps } from "remix/component"

import { choiceStyle } from "../choice-style.ts"

/* The browser draws the box, in the `accent-color` of the page. */
const boxStyle = css({
  flex: "none",
  width: "17px",
  height: "17px",
  margin: 0,
  cursor: "inherit",
})

/** A box to tick (02a), named by its children: one of several, or a yes that is sent with a form. */
export function Checkbox(
  handle: Handle<Omit<ElementProps<"input">, "class" | "mix" | "role" | "type">>
) {
  return () => {
    const { children, ...attributes } = handle.props
    return (
      <label mix={choiceStyle}>
        <input {...attributes} mix={boxStyle} type="checkbox" />
        {children}
      </label>
    )
  }
}