import { type Database, inList } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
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
import { type RelationshipNote } from "../../utils/relationship-notes.ts"
import {
  type RelationshipWarning,
  writeWarningKey,
} from "../../utils/relationship-warnings.ts"
import { refuseSave } from "../refuse-save.ts"

type Outcome =
  | {
      kind: "saved"
      notes: RelationshipNote[]
      /** The two and everybody the notes name, by their id. */
      people: Map<string, PersonRow>
    }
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
 * Stores a relationship from both sides. Whether the two can still be that to each other is read in the
 * same transaction, because the form offers what fitted when it was opened, and without a script everybody.
 * What is only unlikely is saved once the form confirms each warning by its key.
 */
export async function saveRelationship(
  database: Database,
  relationship: NewRelationship,
  confirmedWarnings: string[] = []
): Promise<Outcome> {
  const { personId, relativeId } = relationship
  let outcome: Outcome = { kind: "missing-person" }

  const reason = await refuseSave(() =>
    runTransaction(database, async (transaction) => {
      const person = await transaction.find(persons, personId)
      if (person === null) return
      const relative = await transaction.find(persons, relativeId)
      if (relative === null) {
        outcome = { kind: "missing-relative" }
        return
      }
      const refusal = await findRefusal(transaction, relationship)
      if (refusal !== undefined) {
        outcome = { kind: "unfit", person, refusal, relative }
        return
      }
      const { notes, warnings } = await checkRelationship(
        transaction,
        relationship,
        person,
        relative,
        Temporal.Now.plainDateISO()
      )
      const isConfirmed = warnings.every((warning) =>
        confirmedWarnings.includes(writeWarningKey(warning))
      )
      if (!isConfirmed) {
        outcome = { kind: "unconfirmed", warnings }
        return
      }
      await createRelationships(transaction, [relationship])
      const siblingIds = notes.flatMap((note) =>
        note.kind === "new-siblings" ? note.siblingIds : []
      )
      const siblings = await transaction
        .query(persons)
        .where(inList(persons.id, siblingIds))
        .all()
      const people = new Map(
        [person, relative, ...siblings].map((each) => [each.id, each])
      )
      outcome = { kind: "saved", notes, people }
    })
  )
  return reason === undefined ? outcome : { kind: "refused", reason }
}