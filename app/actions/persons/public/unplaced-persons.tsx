import { css, type Handle } from "remix/component"

import { FieldLabel } from "../../../ui/public/field-label/component.tsx"
import { FieldSelect } from "../../../ui/public/field-select/component.tsx"
import { Field } from "../../../ui/public/field/component.tsx"
import { speakPerson } from "../../../ui/public/describe-person.ts"
import { PersonDetails } from "../../../ui/public/person-details/component.tsx"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import {
  EVENT_PLACEMENTS,
  type EventPlacement,
  type EventPlacements,
  toPlacementName,
} from "./event-placement.ts"

type Props = {
  /** What is chosen for each of them when the page comes. */
  defaultPlacements: EventPlacements
  /** By the id of the person. */
  errors: Record<string, string[] | undefined>
  persons: PersonChoice[]
}

/** The words of the timeline, where the event says _související_ or nothing. */
const LABELS: Record<EventPlacement, string> = {
  unplaced: "Nechat bez zařazení",
  own: "Vlastní událost",
  related: "Související událost",
  removed: "Odebrat z události",
}

const partStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-1)",
  "& > h4": {
    color: "var(--text-secondary)",
    font: "var(--type-label)",
  },
  "& > p": { margin: 0, color: "var(--text-muted)", font: "var(--type-hint)" },
})

const listStyle = css({
  margin: "var(--space-1) 0 0",
  padding: 0,
  border: "1px dashed var(--text-faint)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-inset)",
  color: "var(--text-primary)",
  listStyle: "none",
  "& > li": {
    padding: "var(--space-2) 9px var(--space-2) 13px",
    "@media (width < 48rem)": { padding: "10px 13px var(--space-3)" },
  },
  "& > li + li": { borderTop: "1px solid var(--border-default)" },
})

const personStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "center",
  gap: "var(--space-2) var(--space-4)",
  "@media (width >= 48rem)": {
    gridTemplateColumns: "minmax(0, 1fr) 220px",
  },
  // As high as a finger needs.
  "& select": { "@media (width < 48rem)": { minHeight: "44px" } },
})

/**
 * Those linked to an event whom nobody has placed (15k). Whoever leaves the answer alone changes nothing,
 * and a person stays on their row whatever the answer is, so that it can be taken back.
 */
export function UnplacedPersons(handle: Handle<Props>) {
  const titleId = `unplaced-persons-${handle.id}`
  const noteId = `${titleId}-note`

  return () => {
    const { defaultPlacements, errors, persons } = handle.props
    return (
      <div mix={partStyle}>
        <h4 id={titleId}>Bez zařazení</h4>
        <p id={noteId}>
          U těchto osob není uvedeno, jestli je událost jejich, nebo s nimi jen
          souvisí. Když to nevíš, nech je bez zařazení.
        </p>
        {/* Safari takes a list without marks for no list. */}
        <ul
          aria-describedby={noteId}
          aria-labelledby={titleId}
          mix={listStyle}
          role="list"
        >
          {persons.map((person) => (
            <li key={person.id}>
              <Field errors={errors[person.id]}>
                <div mix={personStyle}>
                  <PersonDetails person={person} />
                  <FieldLabel isHidden>
                    Zařazení: {speakPerson(person)}
                  </FieldLabel>
                  <FieldSelect
                    defaultValue={defaultPlacements[person.id]}
                    name={toPlacementName(person.id)}
                  >
                    {EVENT_PLACEMENTS.map((placement) => (
                      <option key={placement} value={placement}>
                        {LABELS[placement]}
                      </option>
                    ))}
                  </FieldSelect>
                </div>
              </Field>
            </li>
          ))}
        </ul>
      </div>
    )
  }
}