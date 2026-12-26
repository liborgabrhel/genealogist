import { css, type Handle, type RemixNode } from "remix/component"

import { type MessageNote } from "../../utils/message.ts"

type Props = {
  /** What the message offers to do, under the notes that say when. */
  children?: RemixNode
  notes: MessageNote[]
  /** What was done, which the notes follow from. */
  text: string
}

const notesStyle = css({
  flex: 1,
  minWidth: 0,
  "& > p": { margin: 0, font: "var(--type-label)" },
  "& > ul": { margin: 0, padding: 0, listStyle: "none" },
  "& > ul > li": {
    marginTop: "var(--space-2)",
    paddingTop: "var(--space-2)",
    borderTop: "1px solid color-mix(in srgb, currentColor 25%, transparent)",
  },
  "& > form": { marginTop: "var(--space-2)" },
  "& a": {
    color: "var(--toast-action)",
    font: "var(--type-label)",
    textUnderlineOffset: "3px",
    whiteSpace: "nowrap",
  },
})

/** What was done and what follows from it, each on a line of its own (14m). */
export function MessageNotes(handle: Handle<Props>) {
  return () => {
    const { children, notes, text } = handle.props
    return (
      <div mix={notesStyle}>
        <p>{text}</p>
        {/* Safari takes a list without marks for no list. */}
        <ul role="list">
          {notes.map(({ link, text: note }) => (
            <li key={note}>
              {note}
              {link !== undefined && (
                <>
                  {" "}
                  <a
                    aria-label={`${link.label}: ${link.subject}`}
                    href={link.path}
                  >
                    {link.label}
                  </a>
                </>
              )}
            </li>
          ))}
        </ul>
        {children}
      </div>
    )
  }
}