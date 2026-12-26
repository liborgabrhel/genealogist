import { css, type Handle, type RemixNode } from "remix/component"

import { Field } from "../field/component.tsx"
import { hiddenTextStyle } from "../hidden-text-style.ts"

const labelStyle = css({
  color: "var(--text-secondary)",
  font: "var(--type-label)",
})

type Props = {
  children: RemixNode
  /** Only a screen reader reads it, because a heading over the control says the same. */
  isHidden?: boolean
}

/** The name of a `Field`'s control. */
export function FieldLabel(handle: Handle<Props>) {
  return () => {
    const { children, isHidden = false } = handle.props
    const { controlId, labelId } = handle.context.get(Field)
    return (
      <label
        htmlFor={controlId}
        id={labelId}
        mix={isHidden ? hiddenTextStyle : labelStyle}
      >
        {children}
      </label>
    )
  }
}