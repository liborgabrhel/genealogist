import { css, type Handle, type RemixNode } from "remix/component"

import { getFormMessage } from "../../middleware/take-message.ts"
import { type Message } from "../../utils/message.ts"
import { FormFailure } from "../form-failure/component.tsx"
import { FormKey } from "../form-key/component.tsx"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"
import { SavedStrip } from "./saved-strip.tsx"

type Props = {
  action: string
  /** The form is right and could not be saved, so the same one can be sent again. */
  canRetry?: boolean
  /** `DialogBody`, then `DialogFooter`. */
  children: RemixNode
  /**
   * Of a form that a page is drawn again around: `kept` leaves in it what is written there, whatever the
   * server has filled in, and `returned` is the answer to it, with something wrong (log 0033).
   */
  draft?: "kept" | "returned"
  /**
   * What the form is filled in from. Under another one its fields are new, empty but for what the page
   * gives them, when the form stays open after a save.
   */
  entryKey?: string
  /** What is wrong with the form as a whole rather than with one field. */
  errors?: string[]
  /** An `<a>` beside the errors, to where they can be put right when it is not in the form. */
  errorsLink?: RemixNode
  /** A `FormNotice`, when it takes more than a sentence to say what is wrong. */
  notice?: RemixNode
  /** What a form that stays open says of its last save, unless the message left for the page does. */
  saved?: Message
}

export type DialogFormContext = Pick<Props, "draft" | "entryKey">

const formStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateRows: "auto 1fr auto",
})

const topStyle = css({
  "&:has(> :is([data-form-notice], [role]:not(:empty)))": {
    padding: "var(--space-4) var(--space-6) 0",
    "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
    "@container (width >= 880px)": {
      "[data-form-beside] &": { paddingInline: "20px" },
    },
  },
  // What the form has come back with is still in it, and nothing of that is saved.
  "form:has(> [data-is-returned]) > &": {
    "& [data-saved-strip]": { display: "none" },
    '&:not(:has(> [role="alert"]:not(:empty)))': { padding: 0 },
  },
})

/**
 * The form of a `Dialog`. What went wrong with it as a whole stands over its fields, and so does what a
 * form that stays open has just saved.
 */
export function DialogForm(handle: Handle<Props, DialogFormContext>) {
  return () => {
    const { action, canRetry = false, children } = handle.props
    const { draft, entryKey, errors = [], errorsLink } = handle.props
    const { notice, saved = getFormMessage() } = handle.props
    handle.context.set({ draft, entryKey })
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
          <div aria-atomic="false" role="status">
            {saved !== undefined && (
              <SavedStrip message={saved} saveKey={entryKey} />
            )}
          </div>
          <div
            data-rmx-key={entryKey}
            data-rmx-preserve-dom={draft === "kept" ? "" : undefined}
            role="alert"
          >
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