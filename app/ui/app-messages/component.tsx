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
})

/**
 * Where the app says what it has just done (10c). Both regions are on every page, empty too: a
 * screen reader reads only what comes into a region it already knows.
 */
export function AppMessages(handle: Handle<{ isUnderDialog: boolean }>) {
  return () => {
    let message = getMessage()
    if (message?.isInForm) {
      const isSaidByForm =
        handle.props.isUnderDialog && getFormMessage() !== undefined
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