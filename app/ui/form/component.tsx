import { css, type Handle, type Props as ElementProps } from "remix/component"

import { FormFailure } from "../form-failure/component.tsx"
import { FormKey } from "../form-key/component.tsx"

type Props = Omit<ElementProps<"form">, "method" | "mix"> & {
  /** The form is right and could not be saved, so the same one can be sent again. */
  canRetry?: boolean
  /** What is wrong with the form as a whole rather than with one field. */
  errors?: string[]
}

const formStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "start",
  gap: "var(--space-6)",
  width: "100%",
  // The width of the form in 12b.
  maxWidth: "720px",
})

const errorsStyle = css({
  // Takes back the gap after it. With `display: none` a screen reader would not know the region.
  "&:empty": { marginBottom: "calc(-1 * var(--space-6))" },
})

export function Form(handle: Handle<Props>) {
  return () => {
    const { canRetry = false, children, errors = [], ...rest } = handle.props
    return (
      <form {...rest} method="post" mix={formStyle}>
        <FormKey />
        {/*
         * Always here: the runtime pairs the fields after it by their order, and a screen reader
         * reads only what comes into a region it already knows.
         */}
        <div mix={errorsStyle} role="alert">
          {errors.length > 0 && (
            <FormFailure canRetry={canRetry} errors={errors} />
          )}
        </div>
        {children}
      </form>
    )
  }
}