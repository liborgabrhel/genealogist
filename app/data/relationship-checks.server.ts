import { and, type Database, eq, inList } from "remix/data-table"

import {
  findNotes,
  type RelationshipNote,
} from "../utils/relationship-notes.ts"
import {
  findWarnings,
  type ParentAndChild,
  type RelationshipWarning,
} from "../utils/relationship-warnings.ts"
import { findLives } from "./person-lives.server.ts"
import { findRelatives, type NewRelationship } from "./relationships.server.ts"
import { events, eventTypes, personEvents, type PersonRow } from "./tables.ts"

type Checks = {
  /** What is unlikely about it, to be confirmed before it is saved. */
  warnings: RelationshipWarning[]
  /** What to say once it is saved. */
  notes: RelationshipNote[]
}

/**
 * Compares a relationship that is not saved yet with what the archive knows of the two (14c). Whether
 * it can be saved at all says `findRefusal()`.
 */
export async function checkRelationship(
  database: Database,
  { type }: Pick<NewRelationship, "type">,
  person: PersonRow,
  relative: PersonRow,
  today: Temporal.PlainDate
): Promise<Checks> {
  const ids = [person.id, relative.id]
  const lives = await findLives(database, ids)
  const toPerson = ({ id }: PersonRow) => ({ id, life: lives.get(id)! })
  const people = [toPerson(person), toPerson(relative)]

  if (type !== "parent" && type !== "child") {
    const hasWedding = await isWeddingRecorded(database, ids)
    return {
      warnings: [],
      notes: findNotes({ hasWedding, people, type }, today),
    }
  }

  const [parent, child] =
    type === "parent" ? [relative, person] : [person, relative]
  const relatives = await findRelatives(database, ids)
  const ofChild = relatives.get(child.id)!
  const birthOf = ({ id }: PersonRow) => lives.get(id)!.birth?.date ?? null
  const parentIds = ofChild.parents.map(({ id }) => id)
  const parentLives = await findLives(database, parentIds)
  const pair: ParentAndChild = {
    parent: { id: parent.id, gender: parent.gender, birth: birthOf(parent) },
    child: {
      id: child.id,
      birth: birthOf(child),
      parents: parentIds.map((id) => ({
        id,
        birth: parentLives.get(id)!.birth?.date ?? null,
        death: parentLives.get(id)!.death?.date ?? null,
      })),
      stepParentIds: ofChild.stepParents.map(({ id }) => id),
    },
  }
  const siblingIds = new Set(ofChild.siblings.map(({ id }) => id))
  const newSiblingIds = relatives
    .get(parent.id)!
    .children.map(({ id }) => id)
    .filter((id) => id !== child.id && !siblingIds.has(id))
  return {
    warnings: findWarnings(pair),
    notes: findNotes(
      {
        child: { id: child.id, newSiblingIds },
        hasWedding: false,
        people,
        type,
      },
      today
    ),
  }
}

/** Whether both have one wedding, whatever is said of whose it is. */
async function isWeddingRecorded(
  database: Database,
  personIds: string[]
): Promise<boolean> {
  const links = await database
    .query(personEvents)
    .join(events, eq(personEvents.event_id, events.id))
    .join(eventTypes, eq(events.type_id, eventTypes.id))
    .where(
      and(
        inList(personEvents.person_id, personIds),
        eq(eventTypes.key, "marriage")
      )
    )
    .select({ eventId: personEvents.event_id })
    .all()
  // A person is linked to an event once.
  return new Set(links.map(({ eventId }) => eventId)).size < links.length
}