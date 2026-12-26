import { type Database } from "remix/data-table"
import { createAction } from "remix/router"

import { findFittingRoles } from "../../data/fitting-roles.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { findPersonList } from "../../data/person-list.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { type PersonRow } from "../../data/tables.ts"
import { routes } from "../../routes.ts"
import {
  type FieldErrors,
  readText,
  readTexts,
} from "../../utils/form-values.ts"
import { type Message, redirectWithMessage } from "../../utils/message.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import {
  AddRelationshipPage,
  type RelationshipOrigin,
} from "./add-relationship-page.tsx"
import { isOpenedFrom } from "./dialog-origin.ts"
import { EMPTY_PERSON } from "./person-form.ts"
import {
  hrefToList,
  hrefToPerson,
  readPersonsView,
  toSearchParams,
} from "./persons-view.ts"
import {
  PARTNERSHIPS,
  RELATIONSHIP_ROLES,
  type RelationshipRole,
} from "./public/relationship-role.ts"
import { RELATIVE_REQUIRED } from "./public/relative-sentences.ts"
import {
  CONFIRMED_WARNING,
  NAMESAKE_OF,
  parseRelationshipForm,
  type RelationshipValues,
  readRelationshipValues,
} from "./relationship-form.ts"
import { writeNote, writeRefusal } from "./relationship-sentences.ts"
import {
  type AskedRelationship,
  saveRelationship,
} from "./save-relationship.ts"

/** Shows the empty form of a relationship to the person. */
export const openRelationshipForm = createAction(
  routes.persons.addRelationship,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const choices = await readChoices(database, id)
    const origin = await readOrigin(database, id, url)
    if (choices === undefined || origin === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    return render(<AddRelationshipPage {...choices} origin={origin} />)
  }
)

/** Saves the relationship from both sides, or returns the form with what is wrong with it. */
export const submitRelationshipForm = createAction(
  routes.persons.createRelationship,
  async ({ database, formData, params, render, url }) => {
    const { personId: id } = params
    const values = readRelationshipValues(formData)
    const namesakeId = readText(formData, NAMESAKE_OF)
    if (namesakeId !== "") {
      const choices = await readChoices(database, id)
      const origin = await readOrigin(database, id, url)
      if (choices === undefined || origin === undefined) {
        return renderMissingRecord({ render }, { id, kind: "person" })
      }
      const namesake = choices.relatives.find((each) => each.id === namesakeId)
      return render(
        <AddRelationshipPage
          {...choices}
          isNamesake
          origin={origin}
          values={nameNewRelative(values, namesake)}
        />
      )
    }

    const { errors, relationship } = parseRelationshipForm(formData, id)
    const confirmedWarnings = readTexts(formData, CONFIRMED_WARNING)
    const outcome =
      relationship === undefined
        ? undefined
        : await saveRelationship(database, relationship, confirmedWarnings)

    if (outcome?.kind === "saved") {
      const view = readPersonsView(url)
      const path = isOpenedFrom(url, "list")
        ? hrefToList(view)
        : hrefToPerson(id, view)
      return redirectWithMessage(path, {
        ...describeSaved(relationship!, outcome, toSearchParams(view)),
        tone: "info",
      })
    }

    const choices = await readChoices(database, id)
    const origin = await readOrigin(database, id, url)
    if (choices === undefined || origin === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const isRefused = outcome?.kind === "refused"
    // Whoever cannot be chosen is not left in the form.
    const isRelativeKept =
      outcome?.kind !== "unfit" && outcome?.kind !== "missing-relative"
    return render(
      <AddRelationshipPage
        {...choices}
        canRetry={isRefused}
        circle={findCircle(outcome, relationship)}
        confirmedWarnings={isRefused ? confirmedWarnings : []}
        errors={{ ...errors, ...describeRefusal(outcome, relationship) }}
        newRelative={
          relationship && "newRelative" in relationship
            ? relationship.newRelative
            : undefined
        }
        origin={origin}
        warnings={outcome?.kind === "unconfirmed" ? outcome.warnings : []}
        values={isRelativeKept ? values : { ...values, relative: "" }}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)

/** The form turned to somebody who has only the name of the one that cannot be chosen. */
function nameNewRelative(
  values: RelationshipValues,
  namesake: PersonChoice | undefined
): RelationshipValues {
  return {
    ...values,
    relative: "",
    relativeSource: "new",
    newRelative: {
      ...EMPTY_PERSON,
      firstName: namesake?.firstName ?? "",
      lastName: namesake?.lastName ?? "",
    },
  }
}

type Outcome = Awaited<ReturnType<typeof saveRelationship>>

/** The person, everybody else and who of them cannot be what; `undefined` when the person is gone. */
async function readChoices(database: Database, personId: string) {
  const everybody = await findPersonChoices(database)
  const person = everybody.find(({ id }) => id === personId)
  if (person === undefined) return undefined
  const relatives = everybody.filter(({ id }) => id !== personId)
  const fittingRoles = await findFittingRoles(database, personId)
  const findOmitted = (role: RelationshipRole) => {
    // Who can be one kind of a partner can be any.
    const type = role === "partner" ? PARTNERSHIPS[0] : role
    return relatives
      .filter(({ id }) => !fittingRoles.get(id)?.includes(type))
      .map(({ id }) => id)
  }
  return {
    omittedIds: Object.fromEntries(
      RELATIONSHIP_ROLES.map((role) => [role, findOmitted(role)])
    ) as Record<RelationshipRole, string[]>,
    person,
    relatives,
  }
}

/** The page the dialog lies over; `undefined` when it is of a person who is gone. */
async function readOrigin(
  database: Database,
  personId: string,
  url: URL
): Promise<RelationshipOrigin | undefined> {
  const view = readPersonsView(url)
  if (isOpenedFrom(url, "list")) {
    return { kind: "list", persons: await findPersonList(database, view) }
  }
  const profile = await findPersonProfile(database, personId)
  return profile === null ? undefined : { kind: "person", profile, view }
}

const nameOf = ({ first_name, last_name }: PersonRow) =>
  writePersonName(first_name, last_name)

function describeSaved(
  relationship: AskedRelationship,
  { notes, people, relativeId }: Extract<Outcome, { kind: "saved" }>,
  searchParams: ReturnType<typeof toSearchParams>
): Pick<Message, "notes" | "text"> {
  const { personId, type } = relationship
  const findName = (id: string) => nameOf(people.get(id)!)
  const { gender } = people.get(relativeId)!
  const start = "newRelative" in relationship ? "nová osoba " : ""
  const text = `Uloženo — ${start}${findName(relativeId)}, ${writeRelationship(type, gender, findName(personId))}`
  if (notes.length === 0) return { text }
  return {
    text,
    notes: notes.map((note) => ({
      text: writeNote(note, findName),
      // The form where somebody is marked as living, and where their birth and death are.
      ...(note.kind === "long-life" && {
        link: {
          label: "Upravit osobu",
          path: routes.persons.edit.href(
            { personId: note.personId },
            { searchParams }
          ),
          subject: findName(note.personId),
        },
      }),
    })),
  }
}

/** The line that would lead back to its start, for the page to draw. */
function findCircle(
  outcome: Outcome | undefined,
  relationship: AskedRelationship | undefined
) {
  if (outcome?.kind !== "unfit" || outcome.refusal.reason !== "cycle") {
    return undefined
  }
  return {
    ids: outcome.refusal.line,
    relativeId: outcome.relative.id,
    // Nobody else can stand on a line of parents and children twice.
    type: relationship!.type as "parent" | "child",
  }
}

function describeRefusal(
  outcome: Outcome | undefined,
  relationship: AskedRelationship | undefined
): FieldErrors {
  if (outcome?.kind === "refused") return { "": [outcome.reason] }
  if (outcome?.kind === "invalid") return outcome.errors
  if (outcome?.kind === "missing-relative") {
    return {
      "": ["Vztah se neuložil. Vybraná osoba už v archivu není."],
      relative: [RELATIVE_REQUIRED],
    }
  }
  if (outcome?.kind === "unfit" && outcome.refusal.reason !== "cycle") {
    const { person, refusal, relative } = outcome
    return {
      "": [
        writeRefusal(refusal, {
          personName: nameOf(person),
          relative: { gender: relative.gender, name: nameOf(relative) },
          type: relationship!.type,
        }),
      ],
    }
  }
  return {}
}