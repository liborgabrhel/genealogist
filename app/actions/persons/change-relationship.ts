import { type Database, inList } from "remix/data-table"

import {
  findRelationship,
  type NewRelationship,
  removeRelationshipRows,
  rewriteRelationship,
  type StoredRelationship,
} from "../../data/relationships.server.ts"
import { persons } from "../../data/tables.ts"
import {
  judgeRelationship,
  type RefusedSave,
  type SavedRelationship,
  saveOrGiveUp,
  type UnsavedRelationship,
} from "./judge-relationship.ts"

type Outcome =
  | (SavedRelationship & { relationship: StoredRelationship })
  | UnsavedRelationship
  /** It has been deleted since the form was opened. */
  | { kind: "missing" }

/**
 * Changes what two persons are to each other and the note of it, on both sides. The relationship is away
 * while it is judged, so it stands in its own way neither as a duplicate nor as a part of a circle. A
 * note alone changes nothing between the two, so nothing is asked again that was confirmed once.
 */
export async function changeRelationship(
  database: Database,
  relationshipId: string,
  changed: Pick<NewRelationship, "note" | "type">,
  confirmedWarnings: string[] = []
): Promise<Outcome | RefusedSave> {
  return saveOrGiveUp(database, (transaction) =>
    write(transaction, relationshipId, changed, confirmedWarnings)
  )
}

async function write(
  transaction: Database,
  relationshipId: string,
  changed: Pick<NewRelationship, "note" | "type">,
  confirmedWarnings: string[]
): Promise<Outcome> {
  const stored = await findRelationship(transaction, relationshipId)
  if (stored === null) return { kind: "missing" }

  const { personId, relativeId } = stored
  const rows = await transaction
    .query(persons)
    .where(inList("id", [personId, relativeId]))
    .all()
  const people = new Map(rows.map((row) => [row.id, row]))
  const relationship = { ...stored, ...changed }

  await removeRelationshipRows(transaction, stored)
  const judgment: SavedRelationship | UnsavedRelationship =
    changed.type === stored.type
      ? { kind: "saved", notes: [], people }
      : await judgeRelationship(
          transaction,
          changed,
          people.get(personId)!,
          people.get(relativeId)!,
          confirmedWarnings
        )
  if (judgment.kind !== "saved") return judgment

  await rewriteRelationship(transaction, relationship)
  return { ...judgment, relationship }
}