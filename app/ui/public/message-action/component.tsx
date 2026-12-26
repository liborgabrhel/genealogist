import { clientEntry, css, type Handle, on, ref } from "remix/component"

type Props = {
  /** The id of what gets the focus when the message with the pressed button is gone. */
  focusId: string
  label: string
  /** Where the button posts to. */
  path: string
  /** The id of what the button brings back, which gets the focus instead once it is there. */
  returnedId?: string
}

const actionStyle = css({
  marginLeft: "auto",
  "& > button": {
    padding: 0,
    border: 0,
    backgroundColor: "transparent",
    color: "var(--toast-action)",
    cursor: "pointer",
    font: "var(--type-label)",
    whiteSpace: "nowrap",
  },
  "& > button:hover": { textDecoration: "underline" },
  // As high as a finger needs, over the padding of the message (12r).
  "@media (width < 48rem)": {
    "& > button": { minHeight: "44px", marginBlock: "-12px" },
  },
})

/** What a message offers to do (10c). The page under it stays where it was scrolled (12s). */
export const MessageAction = clientEntry(
  import.meta.url,
  function MessageAction(handle: Handle<Props>) {
    let isSent = false

    return () => {
      const { focusId, label, path, returnedId } = handle.props
      return (
        <form
          action={path}
          data-rmx-reset-focus="manual"
          data-rmx-reset-scroll="manual"
          method="post"
          mix={[
            actionStyle,
            on("submit", () => {
              isSent = true
            }),
            ref((_, signal) => {
              signal.addEventListener("abort", () => {
                if (!isSent) return
                setTimeout(() => {
                  // Somebody may have moved it elsewhere while they waited.
                  if (document.activeElement !== document.body) return
                  const returned =
                    returnedId === undefined
                      ? null
                      : document.getElementById(returnedId)
                  if (returned !== null) {
                    returned.focus({ preventScroll: true })
                    returned.scrollIntoView({ block: "nearest" })
                    return
                  }
                  document
                    .getElementById(focusId)
                    ?.focus({ preventScroll: true })
                })
              })
            }),
          ]}
        >
          <button type="submit">{label}</button>
        </form>
      )
    }
  }
)