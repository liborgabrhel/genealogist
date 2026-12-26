import { css, type Handle, type RemixNode } from "remix/component"

import { FormFailure } from "../form-failure/component.tsx"
import { FormKey } from "../form-key/component.tsx"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"

type Props = {
  action: string
  /** The form is right and could not be saved, so the same one can be sent again. */
  canRetry?: boolean
  /** `DialogBody`, then `DialogFooter`. */
  children: RemixNode
  /** What is wrong with the form as a whole rather than with one field. */
  errors?: string[]
  /** An `<a>` beside the errors, to where they can be put right when it is not in the form. */
  errorsLink?: RemixNode
  /** A `FormNotice`, when it takes more than a sentence to say what is wrong. */
  notice?: RemixNode
}

const formStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateRows: "auto 1fr auto",
})

const topStyle = css({
  "&:has(> :is([data-form-notice], [role=alert]:not(:empty)))": {
    padding: "var(--space-4) var(--space-6) 0",
    "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
  },
})

/** The form of a `Dialog`. What went wrong with it as a whole stands over its fields. */
export function DialogForm(handle: Handle<Props>) {
  return () => {
    const { action, canRetry = false, children } = handle.props
    const { errors = [], errorsLink, notice } = handle.props
    return (
      <form
        action={action}
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
        method="post"
        mix={formStyle}
      >
        <FormKey />
        <div mix={topStyle}>
          {/* Always here: a screen reader reads only what comes into a region it already knows. */}
          <div role="alert">
            {errors.length > 0 && (
              <FormFailure canRetry={canRetry} errors={errors}>
                {errorsLink}
              </FormFailure>
            )}
          </div>
          {/* Enter presses the first button of a form, which may be another one in the notice. Safari
              passes over a button that is not drawn. */}
          {notice !== undefined && (
            <button
              aria-hidden="true"
              mix={hiddenTextStyle}
              tabIndex={-1}
              type="submit"
            />
          )}
          {/* Not in the region above, which would read it a second time after the focus. */}
          {notice}
        </div>
        {children}
      </form>
    )
  }
}