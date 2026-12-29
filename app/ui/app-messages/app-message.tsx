import { css, type Handle } from "remix/component"

import { type Message } from "../../utils/message.ts"
import { PAGE_TITLE_ID } from "../page-title/component.tsx"
import { MessageAction } from "../public/message-action/component.tsx"
import { MessageClose } from "../public/message-close/component.tsx"
import { ToneMark } from "../tone-mark/component.tsx"
import { MessageNotes } from "./message-notes.tsx"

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

  // The mark and the way out belong to the first sentence.
  "&[data-is-action-under]": { alignItems: "flex-start" },

  '&[data-stay="short"]': {
    animation: "message-leave var(--motion-long) var(--ease-leave) 4s both",
  },
  '&[data-stay="long"]': {
    animation: "message-leave var(--motion-long) var(--ease-leave) 10s both",
  },
  // As long as an action for each note, because each takes a decision (14m).
  '&[data-stay="notes"]': {
    animation:
      "message-leave var(--motion-long) var(--ease-leave) var(--message-stay) both",
  },
  '&[data-notes="1"]': { "--message-stay": "10s" },
  '&[data-notes="2"]': { "--message-stay": "20s" },
  '&[data-notes="3"]': { "--message-stay": "30s" },
  "&:hover, &:focus-within": {
    "--message-clock": "paused",
    animationPlayState: "paused",
  },
  "&[hidden]": { display: "none" },

  "& :focus-visible": { outlineColor: "var(--toast-action)" },
})

const textStyle = css({ minWidth: 0 })

const LONGEST_LABEL_BESIDE = 15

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
  textAlign: "end",
  counterReset: "message-seconds var(--message-seconds)",
  animation: "message-count 10s steps(10) both",
  animationPlayState: "var(--message-clock, running)",
  "&::after": { content: 'counter(message-seconds) " s"' },
})

/**
 * One message: 4 seconds, 10 with an action and for each note, and one that failed until it is closed
 * (10c).
 */
export function AppMessage(handle: Handle<{ message: Message }>) {
  // A page drawn over another one keeps its elements; a new key starts the clock again.
  const key = crypto.randomUUID()

  return () => {
    const { action, notes, text, tone } = handle.props.message
    let stay: "short" | "long" | "notes" | undefined
    if (tone !== "danger") {
      if (action !== undefined) stay = "long"
      else stay = notes === undefined ? "short" : "notes"
    }
    // A longer label would leave the sentence too little room beside it (15r).
    const isActionUnder =
      notes !== undefined ||
      (action !== undefined && action.label.length > LONGEST_LABEL_BESIDE)
    const actionButton = action !== undefined && (
      <MessageAction
        focusId={PAGE_TITLE_ID}
        label={action.label}
        path={action.path}
        returnedId={action.focusId}
      />
    )

    return (
      <div
        data-message=""
        data-is-action-under={isActionUnder ? "" : undefined}
        data-notes={notes?.length}
        data-rmx-key={key}
        data-stay={stay}
        data-tone={tone}
        mix={messageStyle}
      >
        <ToneMark tone={tone} />
        {!isActionUnder ? (
          <span mix={textStyle}>{text}</span>
        ) : (
          <MessageNotes notes={notes} text={text}>
            {actionButton}
          </MessageNotes>
        )}
        {!isActionUnder && actionButton}
        {stay === "long" ? (
          <span aria-hidden="true" mix={secondsStyle} />
        ) : (
          <MessageClose focusId={PAGE_TITLE_ID} />
        )}
      </div>
    )
  }
}