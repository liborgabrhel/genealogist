import { type Database, inList } from "remix/data-table"

import { endAnswerByDate, toSpanColumns } from "./date-columns.ts"
import { type EventRole } from "./event-columns.ts"
import { type EventRecord } from "./event-record.server.ts"
import { saveEventTypes } from "./event-types.server.ts"
import { type NewEvent } from "./new-event.server.ts"
import { findLives } from "./person-lives.server.ts"
import { events, eventTypes, personEvents, persons } from "./tables.ts"

export type EventCorrection = NewEvent & {
  /** Left out where the event has none, because nothing else writes one. */
  description?: string | null
  /** Those whose link stays as the archive has it, because nobody has placed them. */
  unplacedIds: string[]
}

/**
 * Writes what an event should be, with its links. Everybody whose own death it is, is marked as living no
 * more. Whoever has lost their death is not marked as living again: the archive does not know whether they
 * were before.
 *
 * @returns The ids of those who have lost their death and are left without the mark.
 */
export async function correctEvent(
  transaction: Database,
  recorded: EventRecord,
  correction: EventCorrection
): Promise<string[]> {
  const { date, description, name, note, ownerIds, place, type } = correction
  const typeId = (await saveEventTypes(transaction, [type])).get(type)!
  const now = new Date().toISOString()
  await transaction.update(events, recorded.id, {
    name,
    type_id: typeId,
    ...toSpanColumns(date),
    ...endAnswerByDate(date),
    place,
    note,
    ...(description !== undefined && { description }),
    updated_at: now,
  })
  await writeLinks(transaction, recorded.id, correction)

  const { key } = (await transaction.find(eventTypes, typeId))!
  if (key === "death" && ownerIds.length > 0) {
    await transaction
      .query(persons)
      .where(inList("id", ownerIds))
      .where({ is_alive: true })
      .update({ is_alive: false, updated_at: now })
  }
  return recorded.type.key === "death"
    ? findWithoutDeath(transaction, recorded.ownerIds)
    : []
}

/** Those who are not marked as living, and of whom no death says why. */
export async function findWithoutDeath(
  database: Database,
  personIds: string[]
): Promise<string[]> {
  const lives = await findLives(database, personIds)
  return personIds.filter((id) => {
    const life = lives.get(id)
    return life?.death === null && life.state.kind === "deceased"
  })
}

/** Touches only the links that differ, so that whoever nobody has placed stays so. */
async function writeLinks(
  transaction: Database,
  eventId: string,
  { ownerIds, relatedIds, unplacedIds }: EventCorrection
): Promise<void> {
  const wanted = new Map<string, EventRole>([
    ...ownerIds.map((id) => [id, "own"] as const),
    ...relatedIds.map((id) => [id, "related"] as const),
  ])
  const links = await transaction
    .query(personEvents)
    .where({ event_id: eventId })
    .all()
  for (const { person_id, role } of links) {
    const key = { person_id, event_id: eventId }
    const wantedRole = wanted.get(person_id)
    wanted.delete(person_id)
    if (wantedRole === undefined) {
      if (!unplacedIds.includes(person_id)) {
        await transaction.delete(personEvents, key)
      }
    } else if (wantedRole !== role) {
      await transaction.update(personEvents, key, { role: wantedRole })
    }
  }
  await transaction.createMany(
    personEvents,
    [...wanted].map(([person_id, role]) => ({
      person_id,
      event_id: eventId,
      role,
    }))
  )
}