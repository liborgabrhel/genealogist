import { css, type Handle } from "remix/component"

import { type NewPerson } from "../../data/persons.server.ts"
import { AnswerWording } from "../../ui/answer-wording/component.tsx"
import { FormNoticeTitle } from "../../ui/form-notice-title/component.tsx"
import { FormNotice } from "../../ui/form-notice/component.tsx"
import { Button } from "../../ui/public/button/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import {
  type RelationshipWarning,
  writeWarningKey,
} from "../../utils/relationship-warnings.ts"
import { CONFIRMED_WARNING, SAVE_AS_STEP } from "./relationship-form.ts"
import { writeWarning } from "./relationship-sentences.ts"
import { toNewPersonId } from "./save-relationship.ts"

type Props = {
  /** The relationship is in the archive as something else, and who the other person is stays. */
  isChange?: boolean
  /** Who is written down with the relationship, when the other person is new. */
  newRelative?: NewPerson
  /** Everybody else the warnings can name, by their id. */
  people: Map<string, PersonChoice>
  /** What the relative was to become. */
  role: "parent" | "child"
  /** Selects the form while it holds the answers that were warned of. */
  validFor: string
  warnings: RelationshipWarning[]
}

const listStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  margin: 0,
  padding: 0,
  listStyle: "none",
  "& > li": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    paddingTop: "10px",
    borderTop: "1px solid var(--notice-rule)",
  },
  "& strong": { font: "var(--type-label)" },
  "& [data-is-advice]": { marginTop: "6px" },
  "& [data-is-action]": { marginTop: "10px" },
})

/** What is unlikely about the relationship that is not saved yet, to be confirmed or corrected (14k). */
export function RelationshipWarnings(handle: Handle<Props>) {
  return () => {
    const { isChange = false, validFor, warnings } = handle.props
    return (
      <FormNotice tone="warning" validFor={validFor}>
        <FormNoticeTitle>
          <AnswerWording validFor={validFor}>
            <span>
              {isChange
                ? "Změna ještě není uložená. Zkontroluj ji."
                : "Vztah ještě není uložený. Zkontroluj ho."}
            </span>
            <span>
              Varování platí pro předchozí výběr. Nový se zkontroluje při
              uložení.
            </span>
          </AnswerWording>
        </FormNoticeTitle>
        {/* Safari takes a list without marks for no list. */}
        <ul mix={listStyle} role="list">
          {warnings.map((warning) => (
            <li key={warning.kind}>
              <strong>{writeWarning(warning)}</strong>
              {warning.kind === "third-parent"
                ? renderParents(warning, handle.props)
                : renderBirths(warning, handle.props)}
              <input
                type="hidden"
                name={CONFIRMED_WARNING}
                value={writeWarningKey(warning)}
              />
            </li>
          ))}
        </ul>
      </FormNotice>
    )
  }
}

type BirthWarning = Exclude<RelationshipWarning, { kind: "third-parent" }>
type ParentsWarning = Extract<RelationshipWarning, { kind: "third-parent" }>

function renderBirths(
  { childBirth, childId, parentBirth, parentId }: BirthWarning,
  props: Props
) {
  return (
    <>
      <p>
        Rodič: {nameOf(props, parentId)}, narození {writeDateSpan(parentBirth)}
      </p>
      <p>
        Dítě: {nameOf(props, childId)}, narození {writeDateSpan(childBirth)}
      </p>
      <p data-is-advice="">
        {props.isChange
          ? "Zkontroluj, kdo je čí rodič a jestli data sedí."
          : "Zkontroluj, kdo je čí rodič, jestli nejde o jmenovce a jestli data sedí."}
      </p>
    </>
  )
}

function renderParents(
  { canBeStep, childId, knownParents }: ParentsWarning,
  props: Props
) {
  const { people, role, validFor } = props
  // Somebody may have been deleted since the warning was found.
  const parents = knownParents.flatMap(({ id }) => people.get(id) ?? [])
  return (
    <>
      <p>Dítě: {nameOf(props, childId)}</p>
      <p>
        Rodiče:{" "}
        {parents.map(({ firstName, id, lastName, years }, index) => (
          <span key={id}>
            {index > 0 && ", "}
            {writePersonName(firstName, lastName)}{" "}
            <span aria-hidden="true">({years.text})</span>
            <span mix={hiddenTextStyle}>({years.spoken})</span>
          </span>
        ))}
      </p>
      <p data-is-advice="">
        {props.isChange
          ? "Další rodič být může, třeba po adopci."
          : "Dalšího rodiče můžeš přidat, třeba po adopci."}
        {canBeStep &&
          " Pokud jde o partnera rodiče, můžeš vztah uložit jako nevlastní."}
      </p>
      {canBeStep && (
        <div data-is-action="">
          <AnswerWording validFor={validFor}>
            <span>
              <Button name={SAVE_AS_STEP} type="submit" value="yes">
                {role === "parent"
                  ? "Uložit jako nevlastního rodiče"
                  : "Uložit jako nevlastní dítě"}
              </Button>
            </span>
          </AnswerWording>
        </div>
      )}
    </>
  )
}

function nameOf({ newRelative, people }: Props, id: string): string {
  const isNew = newRelative !== undefined && toNewPersonId(newRelative) === id
  const person = isNew ? newRelative : people.get(id)
  return person ? writePersonName(person.firstName, person.lastName) : ""
}