import { type Database } from "remix/data-table"

import { type EventTypeKey } from "../../data/event-columns.ts"
import { findEventType, listEventTypes } from "../../data/event-types.server.ts"
import { findEvents } from "../../data/events.server.ts"
import {
  applyChange,
  LIFE_EVENT_KEYS,
  type RecordedLifeEvents,
} from "../../data/life-events.server.ts"
import { findLives } from "../../data/person-lives.server.ts"
import { isRemoved } from "../../data/person-record.server.ts"
import { type NewPerson } from "../../data/persons.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { isDeathBeforeBirth } from "../../utils/partial-date.ts"
import {
  type DateSpan,
  keepTogether,
  writeDateSpan,
} from "../../utils/public/date-text.ts"
import { lifeEventFieldName } from "./life-event-form.ts"
import { eventFieldName } from "./public/event-values.ts"

/** What a person has at most once among the events that are their own. */
const ONCE_IN_LIFE: Partial<Record<EventTypeKey, string>> = {
  birth: "Jako vlastní nech jen jedno narození.",
  death: "Jako vlastní nech jen jedno úmrtí.",
}

const NO_LIFE_EVENTS: RecordedLifeEvents = { birth: null, death: null }

type OwnEvent = {
  key: EventTypeKey | null | undefined
  date: DateSpan
  /** The fields that show a second event of the kind, and a date that cannot be true. */
  field: string
  dateField: string
}

/**
 * What is wrong with the events of a person that only the database can tell.
 *
 * @param recorded The birth and the death the person has in the archive.
 */
export async function checkEvents(
  database: Database,
  person: NewPerson,
  recorded = NO_LIFE_EVENTS
): Promise<FieldErrors> {
  const { eventsToConnect, eventsToCreate } = person
  const known = await findEvents(
    database,
    eventsToConnect.map(({ id }) => id)
  )
  if (eventsToConnect.some(({ id }) => !known.has(id))) {
    return { "": ["Některá z vybraných událostí už neexistuje"] }
  }

  const types = await listEventTypes(database)
  const ownEvents: OwnEvent[] = [
    ...LIFE_EVENT_KEYS.flatMap((key) => {
      if (key === "death" && isRemoved(recorded.death, person)) return []
      const facts = applyChange(recorded[key], person[key])
      const field = lifeEventFieldName(key, "date")
      // The switch hides a death written since the form was opened.
      const dateField =
        key === "death" && person.isAlive
          ? lifeEventFieldName("birth", "date")
          : field
      return facts ? [{ date: facts.date, dateField, field, key }] : []
    }),
    ...eventsToConnect
      .filter(({ role }) => role === "own")
      .map(({ id }) => ({
        ...known.get(id)!,
        dateField: "ownEventsToConnect",
        field: "ownEventsToConnect",
      })),
    ...eventsToCreate.flatMap(({ date, role, type }, index) =>
      role === "own"
        ? {
            date,
            dateField: eventFieldName(index, "date"),
            field: eventFieldName(index, "type"),
            key: findEventType(types, type)?.key,
          }
        : []
    ),
  ]

  const errors = findRepeated(ownEvents)
  if (Object.keys(errors).length > 0) return errors
  return {
    ...(await findReversedCoOwners(database, person, recorded)),
    ...findReversed(ownEvents),
  }
}

function findRepeated(ownEvents: OwnEvent[]): FieldErrors {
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

/** Nothing says which of the two dates is wrong, so the sentence names both and stands at the later. */
function findReversed(ownEvents: OwnEvent[]): FieldErrors {
  const birth = ownEvents.find(({ key }) => key === "birth")
  const death = ownEvents.find(({ key }) => key === "death")
  if (!birth || !death || !isDeathBeforeBirth(birth.date, death.date)) return {}
  return {
    [death.dateField]: [
      `Úmrtí vychází dřív než narození ${write(birth.date)}. Zkontroluj obě data.`,
    ],
  }
}

type LifeEventDates = { date: DateSpan } | null

/** A birth or a death that is somebody else's too must stay possible for them, whom no field shows. */
async function findReversedCoOwners(
  database: Database,
  person: NewPerson,
  recorded: RecordedLifeEvents
): Promise<FieldErrors> {
  const errors: FieldErrors = {}
  for (const key of LIFE_EVENT_KEYS) {
    const event = recorded[key]
    const { date } = person[key]
    if (event === null || !date) continue
    // Emptied, it is only taken from this person.
    if (applyChange(event, person[key]) === null) continue

    const lives = await findLives(
      database,
      event.coOwners.map(({ id }) => id)
    )
    const messages = event.coOwners.flatMap(({ id, name }) => {
      const life = lives.get(id)!
      const [birth, death] = LIFE_EVENT_KEYS.map((other) =>
        // The form may correct the other event for them as well.
        recorded[other]?.coOwners.some((owner) => owner.id === id)
          ? (applyChange(recorded[other], person[other]) ?? recorded[other])
          : life[other]
      ) as [LifeEventDates, LifeEventDates]
      if (key === "birth") {
        if (death === null || !isDeathBeforeBirth(date, death.date)) return []
        return `U osoby ${name} by úmrtí ${write(death.date)} vycházelo dřív než narození. Zkontroluj datum narození.`
      }
      if (birth === null || !isDeathBeforeBirth(birth.date, date)) return []
      return `U osoby ${name} by úmrtí vycházelo dřív než narození ${write(birth.date)}. Zkontroluj datum úmrtí.`
    })
    if (messages.length > 0) {
      errors[lifeEventFieldName(key, "date")] = messages
    }
  }
  return errors
}

const write = (date: DateSpan) => keepTogether(writeDateSpan(date))