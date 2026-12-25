import { type Database } from "remix/data-table"

import { newRow } from "./new-row.ts"
import { type EventTypeRow, eventTypes } from "./tables.ts"

export type EventTypeListItem = Pick<EventTypeRow, "id" | "key" | "name">

/** The types an event can have, by name. */
export async function listEventTypes(
  database: Database
): Promise<EventTypeListItem[]> {
  const types = await database
    .query(eventTypes)
    .select("id", "key", "name")
    .all()
  return types.toSorted((first, second) =>
    first.name.localeCompare(second.name, "cs")
  )
}

/**
 * The type a text names, or has as its key. Case, accents and the space around it make no other type,
 * as in the migration that made the table.
 */
export function findEventType(
  types: EventTypeListItem[],
  text: string
): EventTypeListItem | undefined {
  const word = foldName(text)
  return (
    types.find((type) => foldName(type.name) === word) ??
    types.find((type) => type.key === word)
  )
}

/** Finds the types the texts name, creates the missing ones, and returns the id for every text. */
export async function saveEventTypes(
  transaction: Database,
  texts: string[]
): Promise<Map<string, string>> {
  const types = await listEventTypes(transaction)
  const ids = new Map<string, string>()
  for (const text of texts) {
    let type = findEventType(types, text)
    if (type === undefined) {
      const row = { ...newRow(), key: null, name: text.trim() }
      await transaction.create(eventTypes, row)
      type = row
      types.push(type)
    }
    ids.set(text, type.id)
  }
  return ids
}

function foldName(name: string): string {
  return name
    .trim()
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")
    .toLowerCase()
}