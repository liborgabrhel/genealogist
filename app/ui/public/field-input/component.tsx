import { type Handle, type Props as ElementProps } from "remix/component"

import { type FieldAttribute, fieldAttributes } from "../field-control.ts"
import { inputStyle } from "../field-control-style.ts"
import { Field } from "../field/component.tsx"

type Props = Omit<
  ElementProps<"input">,
  Exclude<FieldAttribute, "mix"> | "type"
> & {
  /** The id of the `datalist` that suggests what to write. */
  list?: string
  type?: "text" | "file"
}

/** The one-line control of a `Field`, or a file chosen from the computer. */
export function FieldInput(handle: Handle<Props>) {
  return () => {
    const { mix, type = "text", ...attributes } = handle.props
    return (
      <input
        {...attributes}
        {...fieldAttributes(handle.context.get(Field))}
        mix={[inputStyle, mix]}
        // The element's types take each `type` on its own, never a union of them.
        type={type as "text"}
      />
    )
  }
}