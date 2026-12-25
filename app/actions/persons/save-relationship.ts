import { type Database, inList } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import { createPerson, type NewPerson } from "../../data/persons.server.ts"
import { checkRelationship } from "../../data/relationship-checks.server.ts"
import {
  findRefusal,
  type Refusal,
} from "../../data/relationship-refusal.server.ts"
import {
  createRelationships,
  type NewRelationship,
} from "../../data/relationships.server.ts"
import { persons, type PersonRow } from "../../data/tables.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipNote } from "../../utils/relationship-notes.ts"
import {
  type RelationshipWarning,
  writeWarningKey,
} from "../../utils/relationship-warnings.ts"
import { refuseSave } from "../refuse-save.ts"
import { checkEvents } from "./check-events.ts"

/** A relationship to somebody in the archive, or to somebody who is written into it with the relationship. */
export type AskedRelationship = Omit<NewRelationship, "relativeId"> &
  ({ relativeId: string } | { newRelative: NewPerson })

type Outcome =
  | {
      kind: "saved"
      notes: RelationshipNote[]
      /** The two and everybody the notes name, by their id. */
      people: Map<string, PersonRow>
      relativeId: string
    }
  /** Something about the new person cannot be true, by the name of the field. */
  | { kind: "invalid"; errors: FieldErrors }
  /** The two cannot be that to each other. */
  | {
      kind: "unfit"
      person: PersonRow
      refusal: Refusal
      relative: PersonRow
    }
  /** They hardly are, and the form has not confirmed every one of these. */
  | { kind: "unconfirmed"; warnings: RelationshipWarning[] }
  /** One of them has been deleted since the form was opened. */
  | { kind: "missing-person" | "missing-relative" }
  /** The database would not take it, so the same form can be sent again. */
  | { kind: "refused"; reason: string }

/**
 * Stores a relationship from both sides, with the other person when they are new. Whether the two can
 * still be that to each other is read in the same transaction, because the form offers what fitted when
 * it was opened, and without a script everybody. What is only unlikely is saved once the form confirms
 * each warning by its key.
 *
 * A new person is checked as a row like anybody else, so whatever is not saved takes them back.
 */
export async function saveRelationship(
  database: Database,
  asked: AskedRelationship,
  confirmedWarnings: string[] = []
): Promise<Outcome> {
  let outcome: Outcome = { kind: "missing-person" }

  const reason = await refuseSave(async () => {
    try {
      await runTransaction(database, async (transaction) => {
        outcome = await write(transaction, asked, confirmedWarnings)
        if (outcome.kind !== "saved") throw new NothingToSave()
      })
    } catch (error) {
      if (!(error instanceof NothingToSave)) throw error
    }
  })
  return reason === undefined ? outcome : { kind: "refused", reason }
}

/** Only an error makes a transaction take back what it wrote. */
class NothingToSave extends Error {}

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
  const refusal = await findRefusal(transaction, relationship)
  if (refusal !== undefined) return { kind: "unfit", person, refusal, relative }

  const checks = await checkRelationship(
    transaction,
    relationship,
    person,
    relative,
    Temporal.Now.plainDateISO()
  )
  const { notes } = checks
  // The id of a new person is another one at each attempt.
  const warnings =
    newRelative === undefined
      ? checks.warnings
      : checks.warnings.map((warning) =>
          replaceId(warning, relativeId, toNewPersonId(newRelative))
        )
  const isConfirmed = warnings.every((warning) =>
    confirmedWarnings.includes(writeWarningKey(warning))
  )
  if (!isConfirmed) return { kind: "unconfirmed", warnings }

  await createRelationships(transaction, [relationship])
  const siblingIds = notes.flatMap((each) =>
    each.kind === "new-siblings" ? each.siblingIds : []
  )
  const siblings = await transaction
    .query(persons)
    .where(inList(persons.id, siblingIds))
    .all()
  const people = new Map(
    [person, relative, ...siblings].map((each) => [each.id, each])
  )
  return { kind: "saved", notes, people, relativeId }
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