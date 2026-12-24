import { clientEntry, css, type Handle, on } from "remix/component"

import { IconX } from "../icon-x/component.tsx"

type Props = {
  /** The id of what gets the focus when the button that had it is gone. */
  focusId: string
}

const closeStyle = css({
  display: "grid",
  flex: "none",
  placeItems: "center",
  width: "28px",
  height: "28px",
  margin: "-4px -4px -4px auto",
  padding: 0,
  border: 0,
  borderRadius: "var(--radius-button)",
  backgroundColor: "transparent",
  color: "var(--toast-muted)",
  cursor: "pointer",
  "&:hover": { color: "var(--toast-fg)" },
  // Nothing would answer it.
  "@media (scripting: none)": { display: "none" },
})

/** Closes the message it stands in (10c). */
export const MessageClose = clientEntry(
  import.meta.url,
  function MessageClose(handle: Handle<Props>) {
    return () => (
      <button
        aria-label="Zavřít"
        mix={[
          closeStyle,
          on("click", (event) => {
            const message =
              event.currentTarget.closest<HTMLElement>("[data-message]")
            if (message === null) return
            if (message.contains(document.activeElement)) {
              document
                .getElementById(handle.props.focusId)
                ?.focus({ preventScroll: true })
            }
            message.hidden = true
          }),
        ]}
        type="button"
      >
        <IconX />
      </button>
    )
  }
)