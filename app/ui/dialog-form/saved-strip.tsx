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
  "& ul": { margin: 0, padding: 0, listStyle: "none" },
  "& li": {
    paddingTop: "10px",
    borderTop: "1px solid var(--info-line)",
  },
  "& a": {
    position: "relative",
    color: "inherit",
    fontWeight: 600,
    textUnderlineOffset: "3px",
    whiteSpace: "nowrap",
    // As high as a finger needs.
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-12px calc(-1 * var(--space-2))",
    },
  },
})

/** What a form that stays open has just saved, over the fields for the next record (15f). */
export function SavedStrip(handle: Handle<{ message: Message }>) {
  // Two records alike are saved with the same words, and a screen reader reads only what is new.
  const key = crypto.randomUUID()

  return () => {
    const { notes = [], text } = handle.props.message
    const offers = notes.filter(({ link }) => link !== undefined)
    return (
      <div data-rmx-key={key} data-saved-strip="" mix={stripStyle}>
        <ToneMark tone="info" />
        <div>
          <strong>{text}</strong>
          {notes
            .filter(({ link }) => link === undefined)
            .map((note) => (
              <p key={note.text}>{note.text}</p>
            ))}
          {offers.length > 0 && (
            // Safari takes a list without marks for no list.
            <ul role="list">
              {offers.map(({ link, text: note }) => (
                <li key={note}>
                  {note}{" "}
                  <a
                    aria-label={link!.spokenLabel}
                    data-rmx-reset-scroll="manual"
                    href={link!.path}
                  >
                    {link!.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    )
  }
}