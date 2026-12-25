import { css, type Handle } from "remix/component"

import { type Message } from "../../utils/message.ts"
import { PAGE_TITLE_ID } from "../page-title/component.tsx"
import { MessageClose } from "../public/message-close/component.tsx"
import { ToneMark } from "../tone-mark/component.tsx"

/*
 * How long a message stays is an animation, so it needs no script, and the pointer or the focus on
 * it stops the clock. What has left is hidden: it takes no press and is not read.
 */
const messageStyle = css({
  "@keyframes message-leave": { to: { opacity: 0, visibility: "hidden" } },

  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  maxWidth: "440px",
  padding: "var(--space-3) var(--space-4)",
  border: "1px solid var(--message-line)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--message-fill)",
  boxShadow: "var(--elev-3)",
  // Set again for the tone that changes the scheme.
  color: "var(--toast-fg)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  pointerEvents: "auto",
  "--message-fill": "var(--toast-bg)",
  "--message-line": "transparent",

  // The colours of the light theme in both: the dark ones cannot be read on this surface.
  '&[data-tone="danger"]': {
    colorScheme: "light",
    "--message-fill": "var(--toast-danger)",
    "--message-line": "var(--danger-text)",
  },

  '&[data-stay="short"]': {
    animation: "message-leave var(--motion-long) var(--ease-leave) 4s both",
  },
  '&[data-stay="long"]': {
    animation: "message-leave var(--motion-long) var(--ease-leave) 10s both",
  },
  "&:hover, &:focus-within": {
    "--message-clock": "paused",
    animationPlayState: "paused",
  },
  "&[hidden]": { display: "none" },

  "& :focus-visible": { outlineColor: "var(--toast-action)" },
})

const textStyle = css({ minWidth: 0 })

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

/* For the eye alone: read out, it would interrupt the message with every second. */
const secondsStyle = css({
  "@property --message-seconds": {
    syntax: '"<integer>"',
    inherits: "false",
    "initial-value": "10",
  },
  "@keyframes message-count": {
    from: { "--message-seconds": "10" },
    to: { "--message-seconds": "0" },
  },
  flex: "none",
  // The width of _10 s_, so nothing moves at the ninth.
  minWidth: "4ch",
  color: "var(--toast-muted)",
  font: "var(--type-detail)",
  fontVariantNumeric: "tabular-nums",
  textAlign: "end",
  counterReset: "message-seconds var(--message-seconds)",
  animation: "message-count 10s steps(10) both",
  animationPlayState: "var(--message-clock, running)",
  "&::after": { content: 'counter(message-seconds) " s"' },
})

/** One message: 4 seconds, 10 with an action, and one that failed until it is closed (10c). */
export function AppMessage(handle: Handle<{ message: Message }>) {
  // A page drawn over another one keeps its elements; a new key starts the clock again.
  const key = crypto.randomUUID()

  return () => {
    const { action, text, tone } = handle.props.message
    let stay: "short" | "long" | undefined
    if (tone !== "danger") stay = action === undefined ? "short" : "long"

    return (
      <div
        data-message=""
        data-rmx-key={key}
        data-stay={stay}
        data-tone={tone}
        mix={messageStyle}
      >
        <ToneMark tone={tone} />
        <span mix={textStyle}>{text}</span>
        {action !== undefined && (
          <form method="post" action={action.path} mix={actionStyle}>
            <button type="submit">{action.label}</button>
          </form>
        )}
        {stay === "long" ? (
          <span aria-hidden="true" mix={secondsStyle} />
        ) : (
          <MessageClose focusId={PAGE_TITLE_ID} />
        )}
      </div>
    )
  }
}