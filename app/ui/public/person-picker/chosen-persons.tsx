import { css, type Handle, on } from "remix/component"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { IconX } from "../icon-x/component.tsx"
import { speakPerson } from "../describe-person.ts"
import { PersonDetails } from "../person-details/component.tsx"

type Props = {
  onRemove: (person: PersonChoice, event: MouseEvent) => void
  /** The last chosen one first. */
  persons: PersonChoice[]
}

const listStyle = css({
  margin: 0,
  padding: 0,
  border: "1px solid var(--accent-line)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--accent-tint)",
  color: "var(--text-primary)",
  listStyle: "none",
  // A plain select says by itself who is chosen.
  "@media (scripting: none)": { display: "none" },
  "& > li": {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "6px 9px 6px 13px",
    "@media (width < 48rem)": { paddingRight: "3px" },
  },
  "& > li + li": { borderTop: "1px solid var(--accent-line)" },
})

const removeStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  width: "32px",
  height: "32px",
  padding: 0,
  border: 0,
  borderRadius: "var(--radius-button)",
  backgroundColor: "transparent",
  color: "var(--text-muted)",
  cursor: "pointer",
  "&:hover": {
    backgroundColor: "var(--accent-subtle)",
    color: "var(--text-primary)",
  },
  "@media (width < 48rem)": { width: "44px", height: "44px" },
})

/** Who is chosen, under the field and in the same row as in the menu (12c). */
export function ChosenPersons(handle: Handle<Props>) {
  return () => {
    const { onRemove, persons } = handle.props
    return (
      // Safari takes a list without marks for no list.
      <ul aria-label="Vybrané osoby" mix={listStyle} role="list">
        {persons.map((person) => (
          <li key={person.id}>
            <PersonDetails person={person} />
            <button
              aria-label={`Odebrat: ${speakPerson(person)}`}
              mix={[
                removeStyle,
                on("click", (event) => onRemove(person, event)),
                // The focus goes on to the next cross, and a held Enter would press that one too.
                on("keydown", (event) => {
                  if (event.repeat && event.key === "Enter") {
                    event.preventDefault()
                  }
                }),
              ]}
              type="button"
            >
              <IconX size={15} />
            </button>
          </li>
        ))}
      </ul>
    )
  }
}