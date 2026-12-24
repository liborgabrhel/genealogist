import { type Handle, type Props as ElementProps } from "remix/component"

import { type FieldAttribute, fieldAttributes } from "../field-control.ts"
import { inputStyle } from "../field-control-style.ts"
import { Field } from "../field/component.tsx"

type Props = Omit<ElementProps<"input">, FieldAttribute | "type"> & {
  type?: "text" | "date" | "file"
}

/** The one-line control of a `Field`, or a file chosen from the computer. */
export function FieldInput(handle: Handle<Props>) {
  return () => {
    const { type = "text", ...attributes } = handle.props
    return (
      <input
        {...attributes}
        {...fieldAttributes(handle.context.get(Field))}
        mix={inputStyle}
        // The element's types take each `type` on its own, never a union of them.
        type={type as "text"}
      />
    )
  }
}