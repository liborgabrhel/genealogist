import { css, type Handle } from "remix/component"

import { type Message } from "../../utils/message.ts"
import { ToneMark } from "../tone-mark/component.tsx"

const stripStyle = css({
  display: "flex",
  gap: "var(--space-3)",
  padding: "var(--space-3) var(--space-4)",
  border: "1px solid var(--info-line)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--info-tint)",
  color: "var(--info-text)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > div": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "var(--space-2)",
    minWidth: 0,
  },
  "& p": { margin: 0 },
  "& strong": { font: "var(--type-button)" },
})

/** What a form that stays open has just saved, over the fields for the next record (15f). */
export function SavedStrip(handle: Handle<{ message: Message }>) {
  // Two records alike are saved with the same words, and a screen reader reads only what is new.
  const key = crypto.randomUUID()

  return () => {
    const { notes = [], text } = handle.props.message
    return (
      <div data-rmx-key={key} data-saved-strip="" mix={stripStyle}>
        <ToneMark tone="info" />
        <div>
          <strong>{text}</strong>
          {notes.map((note) => (
            <p key={note.text}>{note.text}</p>
          ))}
        </div>
      </div>
    )
  }
}