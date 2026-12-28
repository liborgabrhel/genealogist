import { clientEntry, css, type Handle, ref } from "remix/component"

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
  RelationshipSide,
  SIDE_LIST,
  sidesStyle,
} from "./relationship-side.tsx"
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
  /** What the form came with, of the answers it has. */
  defaultAnswers: Partial<Answers>
  /** What the button that saves is described by. */
  id: string
  /** The id of who the other person will be, there until it is known who they are. */
  relationshipId?: string
  omittedIds?: OmittedIds
  /** Whose relationship it is. */
  person: PreviewedPerson
  /** Everybody else in the archive, for a form that asks for one of them. */
  persons?: (PreviewedPerson & { id: string })[]
  /** The other person, for a form that does not ask who they are. */
  relative?: PreviewedPerson
}

const NO_ANSWERS: Answers = {
  isNew: false,
  newRelative: readTypedPerson(new FormData()),
  partnership: "",
  relative: "",
  role: "",
}

/** What will be saved as far as it is known, from the answers of the form. */
type Preview = {
  isNew: boolean
  /** The role leaves nobody to choose. */
  isNobodyLeft: boolean
  /** As far as they are described, when they are new. */
  relative: PreviewedPerson | undefined
}

/** What is chosen without a script. Only CSS knows of it then. */
function whenChosen(type: RelationshipType): string {
  const isPartner = PARTNERSHIPS.some((partnership) => partnership === type)
  return isPartner
    ? `form:has([name="role"][value="partner"]:checked):has([name="partnership"][value="${type}"]:checked)`
    : `form:has([name="role"][value="${type}"]:checked)`
}

const listStyle = css({
  ...SIDE_LIST,
  // Room for both sides from the start, so that nothing under it moves.
  minHeight: "52px",
  "& [data-is-missing]": { color: "var(--text-muted)" },
  "@media (width < 48rem)": {
    ...SIDE_LIST["@media (width < 48rem)"],
    minHeight: "96px",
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
    let answers: Answers = { ...NO_ANSWERS, ...handle.props.defaultAnswers }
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
      const { id, person, relationshipId, relative } = handle.props
      const personName = writePersonName(person.firstName, person.lastName)
      // The form may have come back from the server with other answers, and with nothing required.
      handle.queueTask((signal) => {
        if (!signal.aborted) readForm()
      })
      return (
        <div
          id={id}
          aria-labelledby={labelId}
          mix={[sidesStyle, ref((node) => (preview = node as HTMLElement))]}
          role="group"
        >
          <span id={labelId}>Co se uloží</span>
          {/* Safari takes a list without marks for no list. */}
          <ul mix={listStyle} role="list">
            {renderPreview(
              answers,
              findPreview(answers, handle.props, isRead),
              person,
              personName,
              relationshipId
            )}
          </ul>
          <ul data-is-scriptless="" mix={listStyle} role="list">
            <li data-when="nothing">
              <span data-is-missing="">Nejdřív vyber vztah, potom osobu.</span>
            </li>
            <li data-when="partner-only">
              <span data-is-missing="">{PARTNERSHIP_REQUIRED}</span>
            </li>
            {RELATIONSHIP_TYPES.map((type) =>
              relative === undefined ? (
                <li key={type} data-when={type}>
                  <span data-is-missing="" data-when-archive="">
                    {UNKNOWN_PERSON}
                  </span>
                  <span data-is-missing="" data-when-new="">
                    {UNNAMED_PERSON}
                  </span>
                  {renderRelationship(type, null, personName)}
                </li>
              ) : (
                renderSides(type, person, relative)
              )
            )}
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
  { omittedIds, persons = [], relative: givenRelative }: Props,
  isRead: boolean
): Preview {
  if (givenRelative !== undefined) {
    return { isNew: false, isNobodyLeft: false, relative: givenRelative }
  }
  if (isNew) {
    const typed = describeTypedPerson(newRelative)
    return { isNew, isNobodyLeft: false, relative: typed }
  }
  const knownRole = toRole(role)
  const omitted =
    isRead && omittedIds !== undefined
      ? findOmitted(knownRole, omittedIds)
      : new Set()
  const offered = persons.filter(({ id }) => !omitted.has(id))
  return {
    isNew,
    isNobodyLeft: knownRole !== undefined && offered.length === 0,
    relative: offered.find(({ id }) => id === relative),
  }
}

function renderPreview(
  { partnership, role }: Answers,
  { isNew, isNobodyLeft, relative }: Preview,
  person: PreviewedPerson,
  personName: string,
  relationshipId: string | undefined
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
          {renderRelationship(
            type,
            relative?.gender ?? null,
            personName,
            relationshipId
          )}
        </li>
        {missing(isNew ? NEW_LAST_NAME_REQUIRED : RELATIVE_REQUIRED)}
      </>
    )
  }
  return renderSides(type, person, relative, isNew)
}

/** What somebody will be to the other one, also before it is known who. */
function renderRelationship(
  type: RelationshipType,
  gender: PreviewedPerson["gender"],
  personName: string,
  id?: string
) {
  return (
    <span id={id} data-is-relationship="">
      {writeRelationship(type, gender, personName)}
    </span>
  )
}

/** Both sides, found by `type` where only CSS knows which one is chosen. */
function renderSides(
  type: RelationshipType,
  person: PreviewedPerson,
  relative: PreviewedPerson,
  isNew = false
) {
  return (
    <>
      <li key={`${type}-relative`} data-when={type}>
        <RelationshipSide
          isNew={isNew}
          otherName={writePersonName(person.firstName, person.lastName)}
          person={relative}
          type={type}
        />
      </li>
      <li key={`${type}-person`} data-when={type}>
        <RelationshipSide
          otherName={writePersonName(relative.firstName, relative.lastName)}
          person={person}
          type={INVERSE_TYPES[type]}
        />
      </li>
    </>
  )
}