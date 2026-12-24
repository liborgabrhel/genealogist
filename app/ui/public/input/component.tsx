import { type Handle, type Props as ElementProps } from "remix/component"

import { ErrorMessages } from "../error-messages/component.tsx"
import { controlStyle, fieldStyle } from "../field-style.ts"
import { Label } from "../label/component.tsx"

type Props = {
  accept?: string
  defaultChecked?: boolean
  defaultValue?: string
  errors?: string[]
  label: string
  name: string
  required?: boolean
  type: "text" | "date" | "file" | "checkbox"
}

export function Input(handle: Handle<Props>) {
  return () => {
    const { errors, label, required, ...rest } = handle.props
    const id = `input-${handle.id}`
    const errorsId = `${id}-errors`
    return (
      <section mix={fieldStyle}>
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
        <input
          // The element's types take each `type` on its own, never a union of them.
          {...(rest as ElementProps<"input">)}
          aria-describedby={errors ? errorsId : undefined}
          aria-invalid={errors ? true : undefined}
          id={id}
          mix={controlStyle}
          required={required}
        />
        <ErrorMessages errors={errors} id={errorsId} />
      </section>
    )
  }
}