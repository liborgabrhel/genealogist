import { type Database } from "remix/data-table"

import { foldText } from "../utils/public/fold-text.ts"
import { type Suggestion } from "../utils/public/suggestions.ts"
import { EVENT_TYPE_KEYS } from "./event-columns.ts"
import { newRow } from "./new-row.ts"
import { events, type EventTypeRow, eventTypes } from "./tables.ts"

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
 * The types to offer for an event, the most used first, then by name. One nobody uses is offered only when
 * the archive knows it by itself, and those stand in the order of life (02m).
 */
export async function listEventTypeSuggestions(
  database: Database
): Promise<Suggestion[]> {
  const types = await listEventTypes(database)
  const useCounts = new Map<string, number>()
  for (const { type_id } of await database
    .query(events)
    .select("type_id")
    .all()) {
    useCounts.set(type_id, (useCounts.get(type_id) ?? 0) + 1)
  }
  const countUses = ({ id }: EventTypeListItem) => useCounts.get(id) ?? 0
  return types
    .filter((type) => type.key !== null || countUses(type) > 0)
    .toSorted(
      (first, second) =>
        countUses(second) - countUses(first) ||
        (countUses(first) === 0
          ? EVENT_TYPE_KEYS.indexOf(first.key!) -
            EVENT_TYPE_KEYS.indexOf(second.key!)
          : 0)
    )
    .map((type) => ({ name: type.name, useCount: countUses(type) }))
}

/**
 * The type a text names, or has as its key. Case, accents and the space around it make no other type,
 * as in the migration that made the table.
 */
export function findEventType(
  types: EventTypeListItem[],
  text: string
): EventTypeListItem | undefined {
  const word = foldText(text)
  return (
    types.find((type) => foldText(type.name) === word) ??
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