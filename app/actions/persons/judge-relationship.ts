import { type Database, inList } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import { checkRelationship } from "../../data/relationship-checks.server.ts"
import {
  findRefusal,
  type Refusal,
} from "../../data/relationship-refusal.server.ts"
import { type NewRelationship } from "../../data/relationships.server.ts"
import { persons, type PersonRow } from "../../data/tables.ts"
import { type RelationshipNote } from "../../utils/relationship-notes.ts"
import {
  type RelationshipWarning,
  writeWarningKey,
} from "../../utils/relationship-warnings.ts"
import { refuseSave } from "../refuse-save.ts"

/*
 * What a new relationship and a changed one have in common: both are written in a transaction that takes
 * back whatever cannot be saved, and both are asked the same questions in it (log 0016).
 */

export type SavedRelationship = {
  kind: "saved"
  notes: RelationshipNote[]
  /** The two and everybody the notes name, by their id. */
  people: Map<string, PersonRow>
}

export type UnsavedRelationship =
  /** The two cannot be that to each other. */
  | {
      kind: "unfit"
      person: PersonRow
      refusal: Refusal
      relative: PersonRow
    }
  /** They hardly are, and the form has not confirmed every one of these. */
  | { kind: "unconfirmed"; warnings: RelationshipWarning[] }

/** The database would not take it, so the same form can be sent again. */
export type RefusedSave = { kind: "refused"; reason: string }

/** Writes in a transaction, which is given up when the outcome says that nothing is saved. */
export async function saveOrGiveUp<Outcome extends { kind: string }>(
  database: Database,
  write: (transaction: Database) => Promise<Outcome>
): Promise<Outcome | RefusedSave> {
  let outcome: Outcome | undefined
  const reason = await refuseSave(async () => {
    try {
      await runTransaction(database, async (transaction) => {
        outcome = await write(transaction)
        if (outcome.kind !== "saved") throw new NothingToSave()
      })
    } catch (error) {
      if (!(error instanceof NothingToSave)) throw error
    }
  })
  return reason === undefined ? outcome! : { kind: "refused", reason }
}

/** Only an error makes a transaction take back what it wrote. */
class NothingToSave extends Error {}

/**
 * Says whether the two can be that to each other. It is asked in the transaction that saves it, because
 * the form offers what fitted when it was opened, and without a script everybody. What is only unlikely
 * passes once the form confirms each warning by its key.
 *
 * @param rename Turns a warning into the one the form knows.
 */
export async function judgeRelationship(
  transaction: Database,
  { type }: Pick<NewRelationship, "type">,
  person: PersonRow,
  relative: PersonRow,
  confirmedWarnings: string[],
  rename = (warning: RelationshipWarning) => warning
): Promise<SavedRelationship | UnsavedRelationship> {
  const refusal = await findRefusal(transaction, {
    personId: person.id,
    relativeId: relative.id,
    type,
  })
  if (refusal !== undefined) return { kind: "unfit", person, refusal, relative }

  const checks = await checkRelationship(
    transaction,
    { type },
    person,
    relative,
    Temporal.Now.plainDateISO()
  )
  const warnings = checks.warnings.map(rename)
  const isConfirmed = warnings.every((warning) =>
    confirmedWarnings.includes(writeWarningKey(warning))
  )
  if (!isConfirmed) return { kind: "unconfirmed", warnings }

  const { notes } = checks
  const siblingIds = notes.flatMap((note) => {
    if (note.kind === "new-siblings") return Object.values(note.siblings).flat()
    return note.kind === "doubtful-siblings" ? note.siblingIds : []
  })
  const siblings = await transaction
    .query(persons)
    .where(inList(persons.id, siblingIds))
    .all()
  return {
    kind: "saved",
    notes,
    people: new Map(
      [person, relative, ...siblings].map((each) => [each.id, each])
    ),
  }
}