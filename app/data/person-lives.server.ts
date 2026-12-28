import { and, type Database, eq, inList } from "remix/data-table"

import { writeAge } from "../utils/partial-date.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { fromSpanColumns } from "./date-columns.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type LifeEvent = { date: DateSpan; place: string | null }

export type PersonLife = {
  birth: LifeEvent | null
  death: LifeEvent | null
  /**
   * `age` is the one at death, _85 let_ or _~63 let_, or `null` when it cannot be counted. `isUndated`
   * is somebody whose year of birth or death is not known, _Datum neznámé_ in the design (00c, 12a).
   */
  state:
    | { kind: "living" }
    | { kind: "deceased"; age: string | null; isUndated: boolean }
}

/**
 * Reads the birth, the death and the state of each person, by the person's id. The years of a person
 * come only from the events that are their own; no screen reads them another way.
 *
 * @param withoutEventId An event to leave out, to see what the rest says without it.
 */
export async function findLives(
  database: Database,
  personIds: string[],
  withoutEventId?: string
): Promise<Map<string, PersonLife>> {
  if (personIds.length === 0) return new Map()
  const people = await database
    .query(persons)
    .where(inList("id", personIds))
    .select("id", "is_alive")
    .all()
  const rows = await database
    .query(personEvents)
    .join(events, eq(personEvents.event_id, events.id))
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(
      and(
        inList(personEvents.person_id, personIds),
        eq(personEvents.role, "own"),
        inList(eventTypes.key, ["birth", "death"])
      )
    )
    .select({
      eventId: events.id,
      personId: personEvents.person_id,
      key: eventTypes.key,
      place: events.place,
      date: events.date,
      date_precision: events.date_precision,
      end_date: events.end_date,
      end_date_precision: events.end_date_precision,
    })
    .all()

  const lifeEvents = new Map(
    rows
      .filter((row) => row.eventId !== withoutEventId)
      .map((row) => [
        `${row.key} ${row.personId}`,
        { date: fromSpanColumns(row), place: row.place },
      ])
  )
  return new Map(
    people.map(({ id, is_alive }) => {
      const birth = lifeEvents.get(`birth ${id}`) ?? null
      const death = lifeEvents.get(`death ${id}`) ?? null
      return [id, { birth, death, state: findState(is_alive, birth, death) }]
    })
  )
}

/** A recorded death counts for more than the mark of the living (00c). */
function findState(
  isAlive: boolean,
  birth: LifeEvent | null,
  death: LifeEvent | null
): PersonLife["state"] {
  if (death === null && isAlive) return { kind: "living" }
  const age =
    birth !== null && death !== null
      ? writeAge(birth.date.start, death.date)
      : undefined
  const isUndated =
    birth?.date.start.year === undefined ||
    (death?.date.start.year ?? death?.date.end?.year) === undefined
  return { kind: "deceased", age: age ?? null, isUndated }
}