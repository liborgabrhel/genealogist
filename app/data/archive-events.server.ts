import { type Database, eq } from "remix/data-table"

import { type DateSpan } from "../utils/public/date-text.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { type EventTypeKey } from "./event-columns.ts"
import { events, eventTypes } from "./tables.ts"

/** An event of the archive without the persons it is of. */
export type ArchiveEvent = {
  id: string
  /** Its own name; the type and the owners stand in for a missing one. */
  name: string | null
  type: { id: string; key: EventTypeKey | null; name: string }
  date: DateSpan
  /** Somebody has said that nobody knows the date, and that it is not looked for (15r). */
  isLeftUndated: boolean
  place: string | null
  description: string | null
  note: string | null
}

/** Reads every event there is, in no order. */
export async function listArchiveEvents(
  database: Database
): Promise<ArchiveEvent[]> {
  const rows = await database
    .query(events)
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .select({
      id: events.id,
      name: events.name,
      typeId: eventTypes.id,
      typeKey: eventTypes.key,
      typeName: eventTypes.name,
      description: events.description,
      note: events.note,
      place: events.place,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
      isLeftUndated: events.is_left_undated,
    })
    .all()
  return rows.map((row): ArchiveEvent => ({
    id: row.id,
    name: row.name,
    type: { id: row.typeId, key: row.typeKey, name: row.typeName },
    date: fromSpanColumns(row),
    isLeftUndated: row.isLeftUndated,
    place: row.place,
    description: row.description,
    note: row.note,
  }))
}