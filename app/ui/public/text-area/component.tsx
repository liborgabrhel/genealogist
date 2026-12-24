import { type Handle, type Props as ElementProps } from "remix/component"

import { ErrorMessages } from "../error-messages/component.tsx"
import { controlStyle, fieldStyle } from "../field-style.ts"
import { Label } from "../label/component.tsx"

type Props = Omit<ElementProps<"textarea">, "id" | "mix"> & {
  label: string
  errors?: string[]
}

export function TextArea(handle: Handle<Props>) {
  return () => {
    const { errors, label, required, ...rest } = handle.props
    const id = `text-area-${handle.id}`
    const errorsId = `${id}-errors`
    return (
      <section mix={fieldStyle}>
        <Label htmlFor={id} required={Boolean(required)}>
          {label}
        </Label>
        <textarea
          {...rest}
          aria-describedby={errors ? errorsId : undefined}
          aria-invalid={errors ? true : undefined}
          id={id}
          mix={controlStyle}
          required={required}
          rows={10}
        />
        <ErrorMessages errors={errors} id={errorsId} />
      </section>
    )
  }
}