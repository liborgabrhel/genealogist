import { css, type Handle } from "remix/component"

import { getFormMessage, getMessage } from "../../middleware/take-message.ts"
import { AppMessage } from "./app-message.tsx"

const messagesStyle = css({
  position: "fixed",
  insetInline: 0,
  bottom: "var(--space-6)",
  zIndex: 3,
  display: "flex",
  justifyContent: "center",
  padding: "0 var(--space-4)",
  // Beside a message the page can still be pressed.
  pointerEvents: "none",
  // Over the page, not over the panel.
  "@media (width >= 48rem)": { left: "232px" },
  // Over the footer of a form that stands over the page (15w), which is there up to this width.
  "@media (width < 1112px) and (height >= 480px)": {
    ":has([data-form-beside]) > &": { bottom: "calc(var(--space-3) + 65px)" },
  },
  // Over what the page shows, not over the form beside it (15z).
  "@media (width >= 1112px)": {
    ":has([data-form-beside]) > &": { right: "344px" },
  },
})

type Props = {
  /** The page has a form that says by itself what it has saved, in a dialog or beside what it shows. */
  hasForm: boolean
}

/**
 * Where the app says what it has just done (10c). Both regions are on every page, empty too: a
 * screen reader reads only what comes into a region it already knows.
 */
export function AppMessages(handle: Handle<Props>) {
  return () => {
    let message = getMessage()
    if (message?.isInForm) {
      const isSaidByForm =
        handle.props.hasForm && getFormMessage() !== undefined
      // Without the form there is nothing its notes could be about.
      message = isSaidByForm ? undefined : { ...message, notes: undefined }
    }
    const isFailure = message?.tone === "danger"
    return (
      <div mix={messagesStyle}>
        <div role="status">
          {message !== undefined && !isFailure && (
            <AppMessage message={message} />
          )}
        </div>
        <div role="alert">
          {message !== undefined && isFailure && (
            <AppMessage message={message} />
          )}
        </div>
      </div>
    )
  }
}