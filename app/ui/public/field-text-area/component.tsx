import { type Handle, type Props as ElementProps } from "remix/component"

import { type FieldAttribute, fieldAttributes } from "../field-control.ts"
import { textAreaStyle } from "../field-control-style.ts"
import { Field } from "../field/component.tsx"

/** The control of a `Field` for a longer text. */
export function FieldTextArea(
  handle: Handle<Omit<ElementProps<"textarea">, FieldAttribute>>
) {
  return () => (
    <textarea
      {...handle.props}
      {...fieldAttributes(handle.context.get(Field))}
      mix={textAreaStyle}
    />
  )
}