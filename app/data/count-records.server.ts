import { type Database } from "remix/data-table"

import { events, persons, photos } from "./tables.ts"

export type RecordCounts = { events: number; persons: number; photos: number }

/** How many records the archive holds in each of its parts. */
export async function countRecords(database: Database): Promise<RecordCounts> {
  return {
    events: await database.query(events).count(),
    persons: await database.query(persons).count(),
    photos: await database.query(photos).count(),
  }
}