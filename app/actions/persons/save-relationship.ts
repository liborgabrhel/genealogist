import { type Database } from "remix/data-table"

import { createPerson, type NewPerson } from "../../data/persons.server.ts"
import {
  createRelationships,
  type NewRelationship,
} from "../../data/relationships.server.ts"
import { persons } from "../../data/tables.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import { checkEvents } from "./check-events.ts"
import {
  judgeRelationship,
  type RefusedSave,
  type SavedRelationship,
  saveOrGiveUp,
  type UnsavedRelationship,
} from "./judge-relationship.ts"

/** A relationship to somebody in the archive, or to somebody who is written into it with the relationship. */
export type AskedRelationship = Omit<NewRelationship, "relativeId"> &
  ({ relativeId: string } | { newRelative: NewPerson })

type Outcome =
  | (SavedRelationship & { relativeId: string })
  | UnsavedRelationship
  /** Something about the new person cannot be true, by the name of the field. */
  | { kind: "invalid"; errors: FieldErrors }
  /** One of them has been deleted since the form was opened. */
  | { kind: "missing-person" | "missing-relative" }

/**
 * Stores a relationship from both sides, with the other person when they are new. A new person is
 * checked as a row like anybody else, so whatever is not saved takes them back.
 */
export async function saveRelationship(
  database: Database,
  asked: AskedRelationship,
  confirmedWarnings: string[] = []
): Promise<Outcome | RefusedSave> {
  return saveOrGiveUp(database, (transaction) =>
    write(transaction, asked, confirmedWarnings)
  )
}

async function write(
  transaction: Database,
  asked: AskedRelationship,
  confirmedWarnings: string[]
): Promise<Outcome> {
  const { note, personId, type } = asked
  const person = await transaction.find(persons, personId)
  if (person === null) return { kind: "missing-person" }

  const newRelative = "newRelative" in asked ? asked.newRelative : undefined
  if (newRelative !== undefined) {
    const errors = await checkEvents(transaction, newRelative)
    if (Object.keys(errors).length > 0) return { kind: "invalid", errors }
  }
  const relativeId =
    "relativeId" in asked
      ? asked.relativeId
      : await createPerson(transaction, asked.newRelative)
  const relative = await transaction.find(persons, relativeId)
  if (relative === null) return { kind: "missing-relative" }

  const relationship = { note, personId, relativeId, type }
  const judgment = await judgeRelationship(
    transaction,
    relationship,
    person,
    relative,
    confirmedWarnings,
    // The id of a new person is another one at each attempt.
    newRelative &&
      ((warning) => replaceId(warning, relativeId, toNewPersonId(newRelative)))
  )
  if (judgment.kind !== "saved") return judgment

  await createRelationships(transaction, [relationship])
  return { ...judgment, relativeId }
}

/** Stands in a warning for the id of somebody who is not in the archive yet. No real id has a space. */
export function toNewPersonId({
  firstName,
  lastName,
}: Pick<NewPerson, "firstName" | "lastName">): string {
  return `new ${writePersonName(firstName, lastName)}`
}

/** Nobody has a new person among the parents they have already, so the two are all a warning can name. */
function replaceId(
  warning: RelationshipWarning,
  id: string,
  replacement: string
): RelationshipWarning {
  const replace = (each: string) => (each === id ? replacement : each)
  return {
    ...warning,
    childId: replace(warning.childId),
    parentId: replace(warning.parentId),
  }
}