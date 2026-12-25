import { css, type Handle, type RemixNode } from "remix/component"

import { FormFailure } from "../form-failure/component.tsx"
import { FormKey } from "../form-key/component.tsx"

type Props = {
  action: string
  /** The form is right and could not be saved, so the same one can be sent again. */
  canRetry?: boolean
  /** `DialogBody`, then `DialogFooter`. */
  children: RemixNode
  /** What is wrong with the form as a whole rather than with one field. */
  errors?: string[]
}

const formStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateRows: "auto 1fr auto",
})

const errorsStyle = css({
  "&:not(:empty)": {
    padding: "var(--space-4) var(--space-6) 0",
    "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
  },
})

/** The form of a `Dialog`. What went wrong with it as a whole stands over its fields. */
export function DialogForm(handle: Handle<Props>) {
  return () => {
    const { action, canRetry = false, children, errors = [] } = handle.props
    return (
      <form
        action={action}
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
        method="post"
        mix={formStyle}
      >
        <FormKey />
        {/* Always here: a screen reader reads only what comes into a region it already knows. */}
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