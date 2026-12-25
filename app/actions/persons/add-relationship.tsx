import { type Database } from "remix/data-table"
import { createAction } from "remix/router"

import { findFittingRoles } from "../../data/fitting-roles.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { findPersonList } from "../../data/person-list.server.ts"
import { type NewRelationship } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { AddRelationshipPage } from "./add-relationship-page.tsx"
import { hrefToList, readPersonsView } from "./persons-view.ts"
import {
  PARTNERSHIPS,
  RELATIONSHIP_ROLES,
  type RelationshipRole,
  ROLE_LABELS,
  toRole,
} from "./public/relationship-role.ts"
import { RELATIVE_REQUIRED } from "./public/relative-sentences.ts"
import {
  parseRelationshipForm,
  readRelationshipValues,
} from "./relationship-form.ts"
import { saveRelationship } from "./save-relationship.ts"

/** Shows the empty form of a relationship to the person. */
export const openRelationshipForm = createAction(
  routes.persons.addRelationship,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const choices = await readChoices(database, id)
    if (choices === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const persons = await findPersonList(database, readPersonsView(url))
    return render(<AddRelationshipPage {...choices} persons={persons} />)
  }
)

/** Saves the relationship from both sides, or returns the form with what is wrong with it. */
export const submitRelationshipForm = createAction(
  routes.persons.createRelationship,
  async ({ database, formData, params, render, url }) => {
    const { personId: id } = params
    const values = readRelationshipValues(formData)
    const { errors, relationship } = parseRelationshipForm(formData, id)
    const outcome =
      relationship === undefined
        ? undefined
        : await saveRelationship(database, relationship)

    if (outcome?.kind === "saved") {
      return redirectWithMessage(hrefToList(readPersonsView(url)), {
        text: describeSaved(relationship!, outcome),
        tone: "info",
      })
    }

    const choices = await readChoices(database, id)
    if (choices === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const isRefused = outcome?.kind === "refused"
    // Whoever cannot be chosen is not left in the form.
    const isRelativeKept = outcome === undefined || isRefused
    return render(
      <AddRelationshipPage
        {...choices}
        canRetry={isRefused}
        errors={{ ...errors, ...describeRefusal(outcome, values.role) }}
        persons={await findPersonList(database, readPersonsView(url))}
        values={isRelativeKept ? values : { ...values, relative: "" }}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)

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

function describeSaved(
  { type }: NewRelationship,
  { person, relative }: Extract<Outcome, { kind: "saved" }>
): string {
  const personName = writePersonName(person.first_name, person.last_name)
  const name = writePersonName(relative.first_name, relative.last_name)
  return `Uloženo — ${name}, ${writeRelationship(type, relative.gender, personName)}`
}

function describeRefusal(
  outcome: Outcome | undefined,
  role: string
): FieldErrors {
  if (outcome?.kind === "refused") return { "": [outcome.reason] }
  if (outcome?.kind === "missing-relative") {
    return {
      "": ["Vztah se neuložil. Vybraná osoba už v archivu není."],
      relative: [RELATIVE_REQUIRED],
    }
  }
  if (outcome?.kind === "unfit") {
    const { first_name, last_name } = outcome.relative
    return {
      "": [
        `Vztah se neuložil. S osobou ${writePersonName(first_name, last_name)} nejde tento vztah přidat. Vyber jinou osobu, nebo změň volbu „${ROLE_LABELS[toRole(role)!]}“ a vyber osobu znovu.`,
      ],
    }
  }
  return {}
}