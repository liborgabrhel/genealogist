import { css, type Handle } from "remix/component"

import { hiddenTextStyle } from "../../../ui/public/hidden-text-style.ts"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import {
  INVERSE_TYPES,
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../../../utils/public/relationship-types.ts"
import { writeRelationship } from "../../../utils/public/relationship-words.ts"
import {
  PARTNERSHIPS,
  ROLE_LABELS,
  toRelationshipType,
  toRole,
} from "./relationship-role.ts"
import {
  PARTNERSHIP_REQUIRED,
  RELATIVE_REQUIRED,
} from "./relative-sentences.ts"

type Props = {
  /** What the button that saves is described by. */
  id: string
  /** The role leaves nobody to choose. */
  isNobodyLeft: boolean
  partnership: string
  /** Whom the relationship is added to. */
  person: PersonChoice
  relative: PersonChoice | undefined
  role: string
}

const previewStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-1)",
  padding: "10px 14px var(--space-3)",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-canvas)",
  color: "var(--text-primary)",
  "& > span": { color: "var(--text-secondary)", font: "var(--type-label)" },
})

/** What is chosen without a script. Only CSS knows of it then. */
function whenChosen(type: RelationshipType): string {
  const isPartner = PARTNERSHIPS.some((partnership) => partnership === type)
  return isPartner
    ? `form:has([name="role"][value="partner"]:checked):has([name="partnership"][value="${type}"]:checked)`
    : `form:has([name="role"][value="${type}"]:checked)`
}

const listStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-1)",
  // Room for both sides from the start, so that nothing under it moves.
  minHeight: "52px",
  margin: 0,
  padding: 0,
  listStyle: "none",
  "& > li": {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0 var(--space-2)",
  },
  "& > li > *": { minWidth: 0, overflowWrap: "anywhere" },
  "& > li > strong": { font: "var(--type-name)" },
  "& [data-is-missing], & [data-is-years]": { color: "var(--text-muted)" },
  "& [data-is-years]": {
    font: "var(--type-detail)",
    fontVariantNumeric: "tabular-nums",
  },
  "& [data-is-incomplete]": { color: "var(--warning-strong)" },
  "@media (width < 48rem)": {
    minHeight: "96px",
    "& [data-is-relationship]": { flexBasis: "100%" },
  },
  "@media (scripting: none)": {
    "&:not([data-is-scriptless])": { display: "none" },
  },
  "&[data-is-scriptless]": {
    display: "none",
    "@media (scripting: none)": { display: "flex" },
    "& > li": { display: "none" },
    'form:not(:has([name="role"]:checked)) & > [data-when="nothing"]': {
      display: "flex",
    },
    'form:has([name="role"][value="partner"]:checked):not(:has([name="partnership"]:checked)) & > [data-when="partner-only"]':
      { display: "flex" },
    ...Object.fromEntries(
      RELATIONSHIP_TYPES.map((type) => [
        `${whenChosen(type)} & > [data-when="${type}"]`,
        { display: "flex" },
      ])
    ),
  },
})

/** The relationship from both sides as it will be saved, and until it can be, what is missing (14a). */
export function RelationshipPreview(handle: Handle<Props>) {
  const labelId = `relationship-preview-${handle.id}`

  return () => {
    const { id, person } = handle.props
    const personName = writePersonName(person.firstName, person.lastName)
    return (
      <div id={id} aria-labelledby={labelId} mix={previewStyle} role="group">
        <span id={labelId}>Co se uloží</span>
        {/* Safari takes a list without marks for no list. */}
        <ul mix={listStyle} role="list">
          {renderSides(handle.props, personName)}
        </ul>
        <ul data-is-scriptless="" mix={listStyle} role="list">
          <li data-when="nothing">
            <span data-is-missing="">Nejdřív vyber vztah, potom osobu.</span>
          </li>
          <li data-when="partner-only">
            <span data-is-missing="">{PARTNERSHIP_REQUIRED}</span>
          </li>
          {RELATIONSHIP_TYPES.map((type) => (
            <li key={type} data-when={type}>
              {renderUnknown(type, personName)}
            </li>
          ))}
        </ul>
      </div>
    )
  }
}

function renderSides(
  { isNobodyLeft, partnership, person, relative, role }: Props,
  personName: string
) {
  const knownRole = toRole(role)
  const type = toRelationshipType(role, partnership)
  const missing = (sentence: string) => (
    <li>
      <span data-is-missing="">{sentence}</span>
    </li>
  )

  if (knownRole === undefined) {
    return missing(
      relative === undefined
        ? "Nejdřív vyber vztah, potom osobu. Vztah tu uvidíš z obou stran."
        : `Vyber, kým je pro osobu ${personName}.`
    )
  }
  if (isNobodyLeft) {
    return missing(
      `Změň volbu „${ROLE_LABELS[knownRole]}“ a pak vyber druhou osobu.`
    )
  }
  if (type === undefined) return missing(PARTNERSHIP_REQUIRED)
  if (relative === undefined) {
    return (
      <>
        <li>{renderUnknown(type, personName)}</li>
        {missing(RELATIVE_REQUIRED)}
      </>
    )
  }
  return (
    <>
      {renderSide(relative, type, personName)}
      {renderSide(
        person,
        INVERSE_TYPES[type],
        writePersonName(relative.firstName, relative.lastName)
      )}
    </>
  )
}

/** What somebody will be to the person, before it is known who. */
function renderUnknown(type: RelationshipType, personName: string) {
  return (
    <>
      <span data-is-missing="">druhá osoba</span>
      <span data-is-relationship="">
        {writeRelationship(type, null, personName)}
      </span>
    </>
  )
}

function renderSide(
  { firstName, gender, lastName, years }: PersonChoice,
  type: RelationshipType,
  otherName: string
) {
  return (
    <li>
      <strong>{writePersonName(firstName, lastName)}</strong>
      <span
        data-is-incomplete={years.isIncomplete ? "" : undefined}
        data-is-years=""
      >
        <span aria-hidden="true">{years.text}</span>
        <span mix={hiddenTextStyle}>{years.spoken}</span>
      </span>
      <span data-is-relationship="">
        {writeRelationship(type, gender, otherName)}
      </span>
    </li>
  )
}