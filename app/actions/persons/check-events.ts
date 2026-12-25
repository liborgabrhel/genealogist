import { type Database } from "remix/data-table"

import { type EventTypeKey } from "../../data/event-columns.ts"
import { findEventType, listEventTypes } from "../../data/event-types.server.ts"
import { findEventKeys } from "../../data/events.server.ts"
import { type NewPerson } from "../../data/persons.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { eventFieldName } from "./public/event-values.ts"

/** What a person has at most once among the events that are their own. */
const ONCE_IN_LIFE: Partial<Record<EventTypeKey, string>> = {
  birth: "Jako vlastní nech jen jedno narození.",
  death: "Jako vlastní nech jen jedno úmrtí.",
}

/** What is wrong with the events of a new person that only the database can tell. */
export async function checkEvents(
  database: Database,
  { eventsToConnect, eventsToCreate }: NewPerson
): Promise<FieldErrors> {
  const keys = await findEventKeys(
    database,
    eventsToConnect.map(({ id }) => id)
  )
  if (eventsToConnect.some(({ id }) => !keys.has(id))) {
    return { "": ["Některá z vybraných událostí už neexistuje"] }
  }

  const types = await listEventTypes(database)
  const ownEvents = [
    ...eventsToConnect.map(({ id, role }) => ({
      field: "ownEventsToConnect",
      key: keys.get(id),
      role,
    })),
    ...eventsToCreate.map(({ role, type }, index) => ({
      field: eventFieldName(index, "type"),
      key: findEventType(types, type)?.key,
      role,
    })),
  ].filter(({ role }) => role === "own")

  const errors: FieldErrors = {}
  const seen = new Set<EventTypeKey>()
  for (const { field, key } of ownEvents) {
    if (key === undefined || key === null) continue
    const message = ONCE_IN_LIFE[key]
    if (message !== undefined && seen.has(key)) {
      errors[field] = [...new Set([...(errors[field] ?? []), message])]
    }
    seen.add(key)
  }
  return errors
}