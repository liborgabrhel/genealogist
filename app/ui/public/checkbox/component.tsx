import { css, type Handle, type Props as ElementProps } from "remix/component"

import { choiceStyle } from "../choice-style.ts"
import { fieldAttributes } from "../field-control.ts"
import { Field, type FieldContext } from "../field/component.tsx"

/* The browser draws the box, in the `accent-color` of the page. */
const boxStyle = css({
  flex: "none",
  width: "17px",
  height: "17px",
  margin: 0,
  cursor: "inherit",
})

/**
 * A box to tick (02a), named by its children: one of several, or a yes that is sent with a form. In a
 * `Field` it needs no `FieldLabel` and has the field's hint and error.
 */
export function Checkbox(
  handle: Handle<Omit<ElementProps<"input">, "class" | "mix" | "role" | "type">>
) {
  return () => {
    const { children, ...attributes } = handle.props
    const field = handle.context.get(Field) as FieldContext | undefined
    return (
      <label mix={choiceStyle}>
        <input
          {...attributes}
          {...(field && fieldAttributes(field))}
          mix={boxStyle}
          type="checkbox"
        />
        {children}
      </label>
    )
  }
}