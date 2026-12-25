import { type Database } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import { findFittingRoles } from "../../data/fitting-roles.server.ts"
import {
  createRelationships,
  type NewRelationship,
} from "../../data/relationships.server.ts"
import { persons, type PersonRow } from "../../data/tables.ts"
import { refuseSave } from "../refuse-save.ts"

type Outcome =
  | { kind: "saved"; person: PersonRow; relative: PersonRow }
  /** The two cannot be that to each other. */
  | { kind: "unfit"; relative: PersonRow }
  /** One of them has been deleted since the form was opened. */
  | { kind: "missing-person" | "missing-relative" }
  /** The database would not take it, so the same form can be sent again. */
  | { kind: "refused"; reason: string }

/**
 * Stores a relationship from both sides. Whether the two can still be that to each other is read in the
 * same transaction, because the form offers what fitted when it was opened, and without a script everybody.
 */
export async function saveRelationship(
  database: Database,
  relationship: NewRelationship
): Promise<Outcome> {
  const { personId, relativeId, type } = relationship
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
      const roles = await findFittingRoles(transaction, personId)
      // The person is not among the others.
      if (!roles.get(relativeId)?.includes(type)) {
        outcome = { kind: "unfit", relative }
        return
      }
      await createRelationships(transaction, [relationship])
      outcome = { kind: "saved", person, relative }
    })
  )
  return reason === undefined ? outcome : { kind: "refused", reason }
}