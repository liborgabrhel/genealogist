import { and, type Database, eq, inList } from "remix/data-table"

import { compareDateSpans } from "../utils/partial-date.ts"
import {
  INVERSE_TYPES,
  type RelationshipType,
} from "../utils/public/relationship-types.ts"
import { newRow } from "./new-row.ts"
import { findLives, type PersonLife } from "./person-lives.server.ts"
import { birthOf, compareFirstNames } from "./person-order.ts"
import { persons, type PersonRow, relationships } from "./tables.ts"

/*
 * Who is what to whom. Each relationship is two rows, one from each side, and the database keeps
 * neither without the other (14a). A row reads "source is `type` of target".
 */

export type NewRelationship = {
  personId: string
  relativeId: string
  /** What the relative is to the person. */
  type: RelationshipType
  note: string | null
}

export type Relative = Pick<
  PersonRow,
  "id" | "first_name" | "last_name" | "gender"
> & {
  /** What they are to the person. */
  type: RelationshipType
  life: PersonLife
}

export type Sibling = Relative & {
  /** The parents both have. */
  sharedParentIds: string[]
  /** Whether somebody wrote them down as siblings, which is needed only without a shared parent (14b). */
  isWritten: boolean
}

export type Relatives = {
  /** A man, a woman, and whose sex is not stated (12o). */
  parents: Relative[]
  /** The current ones first, then the former. */
  partners: Relative[]
  children: Relative[]
  siblings: Sibling[]
  stepParents: Relative[]
  stepChildren: Relative[]
}

/** Writes each relationship from both sides. One that is there already is refused by the database. */
export async function createRelationships(
  transaction: Database,
  created: NewRelationship[]
): Promise<void> {
  // In one statement, because outside a transaction the database would refuse the first row alone.
  await transaction.createMany(
    relationships,
    created.flatMap(({ note, personId, relativeId, type }) => [
      {
        ...newRow(),
        source_person_id: relativeId,
        target_person_id: personId,
        type,
        note,
      },
      {
        ...newRow(),
        source_person_id: personId,
        target_person_id: relativeId,
        type: INVERSE_TYPES[type],
        note,
      },
    ])
  )
}

/**
 * Reads the relatives of each person, by the person's id. The siblings are those who share a parent
 * and those written down as siblings, each once. In every group who was born first is first.
 */
export async function findRelatives(
  database: Database,
  personIds: string[]
): Promise<Map<string, Relatives>> {
  if (personIds.length === 0) return new Map()
  const links = await database
    .query(relationships)
    .where(inList("target_person_id", personIds))
    .select({
      personId: relationships.target_person_id,
      relativeId: relationships.source_person_id,
      type: relationships.type,
    })
    .all()
  const childrenOfParents = await findChildren(
    database,
    links.filter(({ type }) => type === "parent").map((link) => link.relativeId)
  )
  const people = await findPeople(database, [
    ...links.map(({ relativeId }) => relativeId),
    ...[...childrenOfParents.values()].flat(),
  ])

  const linksOfPersons = Map.groupBy(links, ({ personId }) => personId)
  return new Map(
    personIds.map((personId) => {
      const links = linksOfPersons.get(personId) ?? []
      const pick = (...types: RelationshipType[]) =>
        links
          .filter(({ type }) => types.includes(type))
          .map(({ relativeId, type }) => ({ ...people.get(relativeId)!, type }))
          .toSorted(compareRelatives)
      const parents = pick("parent").toSorted(
        (first, second) => rankGender(first) - rankGender(second)
      )

      const writtenIds = new Set(pick("sibling").map(({ id }) => id))
      const sharedParents = new Map<string, string[]>(
        [...writtenIds].map((id) => [id, []])
      )
      for (const { id: parentId } of parents) {
        for (const childId of childrenOfParents.get(parentId) ?? []) {
          if (childId === personId) continue
          sharedParents.set(childId, [
            ...(sharedParents.get(childId) ?? []),
            parentId,
          ])
        }
      }
      const siblings = [...sharedParents].map(([id, sharedParentIds]) => ({
        ...people.get(id)!,
        type: "sibling" as const,
        sharedParentIds,
        isWritten: writtenIds.has(id),
      }))

      return [
        personId,
        {
          parents,
          partners: [
            ...pick("spouse", "partner"),
            ...pick("ex-spouse", "ex-partner"),
          ],
          children: pick("child"),
          siblings: siblings.toSorted(compareRelatives),
          stepParents: pick("step-parent"),
          stepChildren: pick("step-child"),
        },
      ]
    })
  )
}

/** Every parent with every child, for a question about the whole archive. */
export async function listParentLinks(
  database: Database
): Promise<{ childId: string; parentId: string }[]> {
  return database
    .query(relationships)
    .where({ type: "parent" })
    .select({
      childId: relationships.target_person_id,
      parentId: relationships.source_person_id,
    })
    .all()
}

/** The ids of the children by the id of the parent. */
async function findChildren(
  database: Database,
  parentIds: string[]
): Promise<Map<string, string[]>> {
  if (parentIds.length === 0) return new Map()
  const rows = await database
    .query(relationships)
    .where(
      and(
        inList("source_person_id", [...new Set(parentIds)]),
        eq("type", "parent")
      )
    )
    .select("source_person_id", "target_person_id")
    .all()
  const children = new Map<string, string[]>()
  for (const { source_person_id: parentId, target_person_id: id } of rows) {
    children.set(parentId, [...(children.get(parentId) ?? []), id])
  }
  return children
}

async function findPeople(
  database: Database,
  ids: string[]
): Promise<Map<string, Omit<Relative, "type">>> {
  const uniqueIds = [...new Set(ids)]
  if (uniqueIds.length === 0) return new Map()
  const people = await database
    .query(persons)
    .where(inList("id", uniqueIds))
    .select("id", "first_name", "last_name", "gender")
    .all()
  const lives = await findLives(database, uniqueIds)
  return new Map(
    people.map((person) => [
      person.id,
      { ...person, life: lives.get(person.id)! },
    ])
  )
}

/** Who has no year of birth is last. */
function compareRelatives(first: Relative, second: Relative): number {
  return (
    compareDateSpans(birthOf(first), birthOf(second)) ||
    compareFirstNames(first, second)
  )
}

function rankGender({ gender }: Relative): number {
  return gender === null ? 2 : gender === "male" ? 0 : 1
}