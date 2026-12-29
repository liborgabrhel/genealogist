import { type Database } from "remix/data-table"
import { createAction } from "remix/router"

import { findFittingRoles } from "../../data/fitting-roles.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { findPersonList } from "../../data/person-list.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { type PersonRow, persons } from "../../data/tables.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import {
  type FieldErrors,
  readText,
  readTexts,
} from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import {
  AddRelationshipPage,
  hrefToOrigin,
  type RelationshipOrigin,
  type RelationshipOriginAddress,
} from "./add-relationship-page.tsx"
import { isOpenedFrom, readTreePersonId } from "./dialog-origin.ts"
import {
  getPersonsView,
  keepOpenEntry,
  readArchiveOrigin,
  readEventsAddress,
} from "./event-origin.tsx"
import { EMPTY_PERSON } from "./person-form.ts"
import { readPersonOrigin, readPersonOriginAddress } from "./person-origin.tsx"
import { readPersonsView } from "./persons-view.ts"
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
import { readRelationshipPreset } from "./relationship-preset.ts"
import { writeRefusal } from "./relationship-sentences.ts"
import {
  type AskedRelationship,
  saveRelationship,
} from "./save-relationship.ts"
import { describeSaved } from "./saved-relationship-message.ts"

/** Shows the empty form of a relationship to the person. */
export const openRelationshipForm = createAction(
  routes.persons.addRelationship,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const choices = await readChoices(database, id)
    const origin = await readOrigin(database, id, url)
    if (choices === undefined || origin === undefined) {
      return renderMissingPerson({ render }, url, id)
    }
    return render(
      <AddRelationshipPage
        {...choices}
        origin={origin}
        preset={readRelationshipPreset(url)}
      />
    )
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
        return renderMissingPerson({ render }, url, id)
      }
      const namesake = choices.relatives.find((each) => each.id === namesakeId)
      return render(
        <AddRelationshipPage
          {...choices}
          isNamesake
          origin={origin}
          preset={readRelationshipPreset(url)}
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
      const origin = readOriginAddress(url)
      const { notes, people, relativeId } = outcome
      const treePersonId = readTreePersonId(url)
      // Somebody may have deleted the anchor since, and the person has a tree too.
      const isTreeKept =
        treePersonId !== undefined &&
        (await database.find(persons, treePersonId)) !== null
      return redirectWithMessage(
        hrefToOrigin(origin, isTreeKept ? treePersonId : id),
        describeSaved(
          {
            isNewRelative: "newRelative" in relationship!,
            notes,
            people,
            relationship: {
              personId: id,
              relativeId,
              type: relationship!.type,
            },
          },
          getPersonsView(origin)
        )
      )
    }

    const choices = await readChoices(database, id)
    const origin = await readOrigin(database, id, url)
    if (choices === undefined || origin === undefined) {
      return renderMissingPerson({ render }, url, id)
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
        isKnown={
          outcome?.kind === "unfit" &&
          (outcome.refusal.reason === "duplicate" ||
            outcome.refusal.reason === "step-sibling")
        }
        newRelative={
          relationship && "newRelative" in relationship
            ? relationship.newRelative
            : undefined
        }
        origin={origin}
        preset={readRelationshipPreset(url)}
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
  const address = readOriginAddress(url)
  if (address.kind === "events") return readArchiveOrigin(database, address)
  const { kind, view } = address
  if (kind === "list") {
    const persons = await findPersonList(database, view)
    // A page that is not there any more is the last one.
    return { kind, persons, view: persons.view }
  }
  if (kind === "relationships") {
    const profile = await findPersonProfile(database, personId)
    return profile === null ? undefined : { kind, profile, view }
  }
  const treePersonId = readTreePersonId(url)
  const tree =
    treePersonId && (await readPersonOrigin(database, treePersonId, url))
  return tree || readPersonOrigin(database, personId, url)
}

function readOriginAddress(url: URL): RelationshipOriginAddress {
  // The page number in it is of the events, not of the persons.
  if (isOpenedFrom(url, "events") || isOpenedFrom(url, "events-form")) {
    return readEventsAddress(url)
  }
  const view = readPersonsView(url)
  if (isOpenedFrom(url, "list")) return { kind: "list", view }
  return isOpenedFrom(url, "relationships")
    ? { kind: "relationships", view }
    : readPersonOriginAddress(url)
}

const nameOf = ({ first_name, last_name }: PersonRow) =>
  writePersonName(first_name, last_name)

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

/** The dialog may lie over the form of a new event, which stays open without it. */
const renderMissingPerson = (
  context: Pick<AppContext, "render">,
  url: URL,
  id: string
) =>
  keepOpenEntry(readEventsAddress(url), "person", id) ??
  renderMissingRecord(context, { id, kind: "person" })