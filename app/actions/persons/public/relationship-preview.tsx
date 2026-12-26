import { clientEntry, css, type Handle, ref } from "remix/component"

import { hiddenTextStyle } from "../../../ui/public/hidden-text-style.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import {
  INVERSE_TYPES,
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../../../utils/public/relationship-types.ts"
import { writeRelationship } from "../../../utils/public/relationship-words.ts"
import { findOmitted, type OmittedIds } from "./find-omitted.ts"
import {
  PARTNERSHIPS,
  ROLE_LABELS,
  toRelationshipType,
  toRole,
} from "./relationship-role.ts"
import {
  NEW_LAST_NAME_REQUIRED,
  PARTNERSHIP_REQUIRED,
  RELATIVE_REQUIRED,
  writeNobodyLeftAdvice,
} from "./relative-sentences.ts"
import { NEW_SOURCE_SELECTOR, toRelativeSource } from "./relative-source.ts"
import { requireShownFields } from "./require-shown-fields.ts"
import {
  describeTypedPerson,
  type PreviewedPerson,
  readTypedPerson,
  type TypedPerson,
} from "./typed-person.ts"

/** What the form says of the relationship. */
type Answers = {
  /** The other person is a new one, whom `newRelative` describes. */
  isNew: boolean
  newRelative: TypedPerson
  partnership: string
  /** The id of the other person, when they are chosen. */
  relative: string
  role: string
}

type Props = {
  /** What the form came with. */
  defaultAnswers: Answers
  /** What the button that saves is described by. */
  id: string
  omittedIds: OmittedIds
  /** Whom the relationship is added to. */
  person: PreviewedPerson
  /** Everybody else in the archive. */
  persons: (PreviewedPerson & { id: string })[]
}

/** What will be saved as far as it is known, from the answers of the form. */
type Preview = {
  isNew: boolean
  /** The role leaves nobody to choose. */
  isNobodyLeft: boolean
  /** As far as they are described, when they are new. */
  relative: PreviewedPerson | undefined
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
  "& [data-is-new]": {
    padding: "0 var(--space-2)",
    border: "1px solid currentColor",
    borderRadius: "var(--radius-round)",
    color: "var(--accent-text)",
    font: "var(--type-button-small)",
  },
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
    "& > li, & [data-when-new]": { display: "none" },
    [`form:has(${NEW_SOURCE_SELECTOR}) &`]: {
      "& [data-when-new]": { display: "inline" },
      "& [data-when-archive]": { display: "none" },
    },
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

/** What can change an answer. A button that writes a date into its field says so only by its click. */
const ANSWERING_EVENTS = ["input", "change", "click"]

/**
 * The relationship from both sides as it will be saved, and until it can be, what is missing (14a). It
 * follows the form around it, and because it is there whoever the other person is, it also has the
 * browser ask for the fields that are in sight.
 */
export const RelationshipPreview = clientEntry(
  import.meta.url,
  function RelationshipPreview(handle: Handle<Props>) {
    const labelId = `relationship-preview-${handle.id}`
    let preview: HTMLElement
    let answers = handle.props.defaultAnswers
    /** Whether the answers are those of the page, so that somebody can be left out by them. */
    let isRead = false

    function readForm() {
      const form = preview.closest("form")!
      requireShownFields(form)
      const next = readAnswers(new FormData(form))
      if (isRead && JSON.stringify(next) === JSON.stringify(answers)) return
      answers = next
      isRead = true
      void handle.update()
    }

    handle.queueTask((signal) => {
      if (signal.aborted) return
      const form = preview.closest("form")!
      for (const type of ANSWERING_EVENTS) {
        form.addEventListener(type, readForm, { signal: handle.signal })
      }
    })

    return () => {
      const { id, person } = handle.props
      const personName = writePersonName(person.firstName, person.lastName)
      // The form may have come back from the server with other answers, and with nothing required.
      handle.queueTask((signal) => {
        if (!signal.aborted) readForm()
      })
      return (
        <div
          id={id}
          aria-labelledby={labelId}
          mix={[previewStyle, ref((node) => (preview = node as HTMLElement))]}
          role="group"
        >
          <span id={labelId}>Co se uloží</span>
          {/* Safari takes a list without marks for no list. */}
          <ul mix={listStyle} role="list">
            {renderSides(
              answers,
              findPreview(answers, handle.props, isRead),
              person,
              personName
            )}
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
                <span data-is-missing="" data-when-archive="">
                  {UNKNOWN_PERSON}
                </span>
                <span data-is-missing="" data-when-new="">
                  {UNNAMED_PERSON}
                </span>
                {renderRelationship(type, null, personName)}
              </li>
            ))}
          </ul>
        </div>
      )
    }
  }
)

const UNKNOWN_PERSON = "druhá osoba"
const UNNAMED_PERSON = "nová osoba"

function readAnswers(formData: FormData): Answers {
  const read = (name: string) => String(formData.get(name) ?? "")
  return {
    isNew: toRelativeSource(read("relativeSource")) === "new",
    newRelative: readTypedPerson(formData),
    partnership: read("partnership"),
    relative: read("relative"),
    role: read("role"),
  }
}

function findPreview(
  { isNew, newRelative, relative, role }: Answers,
  { omittedIds, persons }: Props,
  isRead: boolean
): Preview {
  if (isNew) {
    const typed = describeTypedPerson(newRelative)
    return { isNew, isNobodyLeft: false, relative: typed }
  }
  const knownRole = toRole(role)
  const omitted = isRead ? findOmitted(knownRole, omittedIds) : new Set()
  const offered = persons.filter(({ id }) => !omitted.has(id))
  return {
    isNew,
    isNobodyLeft: knownRole !== undefined && offered.length === 0,
    relative: offered.find(({ id }) => id === relative),
  }
}

function renderSides(
  { partnership, role }: Answers,
  { isNew, isNobodyLeft, relative }: Preview,
  person: PreviewedPerson,
  personName: string
) {
  const knownRole = toRole(role)
  const type = toRelationshipType(role, partnership)
  const isKnown = relative !== undefined && relative.lastName !== ""
  const missing = (sentence: string) => (
    <li>
      <span data-is-missing="">{sentence}</span>
    </li>
  )

  if (knownRole === undefined) {
    return missing(
      isKnown
        ? `Vyber, kým je pro osobu ${personName}.`
        : "Nejdřív vyber vztah, potom osobu. Vztah tu uvidíš z obou stran."
    )
  }
  if (isNobodyLeft) {
    return missing(writeNobodyLeftAdvice(ROLE_LABELS[knownRole]))
  }
  if (type === undefined) return missing(PARTNERSHIP_REQUIRED)
  if (!isKnown) {
    return (
      <>
        <li>
          <span data-is-missing="">
            {isNew ? UNNAMED_PERSON : UNKNOWN_PERSON}
          </span>
          {renderRelationship(type, relative?.gender ?? null, personName)}
        </li>
        {missing(isNew ? NEW_LAST_NAME_REQUIRED : RELATIVE_REQUIRED)}
      </>
    )
  }
  return (
    <>
      {renderSide(relative, type, personName, isNew)}
      {renderSide(
        person,
        INVERSE_TYPES[type],
        writePersonName(relative.firstName, relative.lastName)
      )}
    </>
  )
}

/** What somebody will be to the other one, also before it is known who. */
function renderRelationship(
  type: RelationshipType,
  gender: PreviewedPerson["gender"],
  personName: string
) {
  return (
    <span data-is-relationship="">
      {writeRelationship(type, gender, personName)}
    </span>
  )
}

function renderSide(
  { firstName, gender, lastName, years }: PreviewedPerson,
  type: RelationshipType,
  otherName: string,
  isNew = false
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
      {isNew && <span data-is-new="">{UNNAMED_PERSON}</span>}
      {renderRelationship(type, gender, otherName)}
    </li>
  )
}