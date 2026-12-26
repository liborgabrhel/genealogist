import { type Database } from "remix/data-table"

import { type SiblingsByKind } from "../utils/relationship-notes.ts"
import {
  findSiblings,
  type ParentLink,
  readFamily,
} from "../utils/sibling-kinds.ts"
import { findParentLinksAround } from "./parent-links.server.ts"
import {
  findRelatives,
  type Relative,
  type Relatives,
  type Sibling,
  type StoredRelationship,
} from "./relationships.server.ts"

/** What happens to the siblings somebody has by a parent or a step-parent, once that one is gone. */
export type SiblingChanges = {
  childId: string
  /** Those who will be no siblings, each as what they are now. */
  lost: Relative[]
  /** Those who will be siblings of another kind, each as what they will be. */
  changed: Relative[]
}

/**
 * Compares the siblings of the child as they are and as they will be without the relationship. `null`
 * when nothing happens to them, as with a relationship of no parent or step-parent.
 */
export async function findSiblingChanges(
  database: Database,
  relationship: StoredRelationship
): Promise<SiblingChanges | null> {
  const childId = findChildId(relationship)
  if (childId === undefined) return null
  const read = async (without?: StoredRelationship) =>
    listSiblings(
      (await findRelatives(database, [childId], without)).get(childId)!
    )
  const now = await read()
  const then = new Map(
    (await read(relationship)).map((sibling) => [sibling.id, sibling])
  )
  const lost = now.filter(({ id }) => !then.has(id))
  const changed = now.flatMap(({ id, type }) => {
    const sibling = then.get(id)
    return sibling === undefined || sibling.type === type ? [] : [sibling]
  })
  if (lost.length === 0 && changed.length === 0) return null
  return { childId, lost, changed }
}

function findChildId({
  personId,
  relativeId,
  type,
}: StoredRelationship): string | undefined {
  if (type === "parent" || type === "step-parent") return personId
  if (type === "child" || type === "step-child") return relativeId
  return undefined
}

function listSiblings({ siblings, stepSiblings }: Relatives): Sibling[] {
  return [...siblings, ...stepSiblings]
}

/** Whom a parent or a step-parent makes a sibling. */
export type NewSiblings = {
  /**
   * Who was no sibling without that parent, each only under what they are now. A relationship that is
   * being changed is away meanwhile, so whom it made a sibling before is among them.
   */
  siblings: SiblingsByKind
  /** Who is written down as a sibling, and by the parents is only a stepsibling now (14aa). */
  doubtfulIds: string[]
}

/**
 * Finds whom the child gets for a sibling of any kind by a parent or a step-parent who is about to be
 * saved.
 *
 * @param ofChild The relatives of the child without that one.
 */
export async function findNewSiblings(
  database: Database,
  added: ParentLink,
  ofChild: Relatives
): Promise<NewSiblings> {
  const toLinks = (parents: Relative[], isStep: boolean): ParentLink[] =>
    parents.map(({ id }) => ({ childId: added.childId, isStep, parentId: id }))
  const links = await findParentLinksAround(database, [
    ...toLinks(ofChild.parents, false),
    ...toLinks(ofChild.stepParents, true),
    added,
  ])
  const known = new Map(
    listSiblings(ofChild).map((sibling) => [sibling.id, sibling])
  )
  const siblings: SiblingsByKind = {
    sibling: [],
    "half-sibling": [],
    "step-sibling": [],
  }
  const doubtfulIds: string[] = []
  for (const [id, { kind }] of findSiblings(added.childId, readFamily(links))) {
    const before = known.get(id)
    if (before === undefined) siblings[kind].push(id)
    else if (kind === "step-sibling" && isOnlyWritten(before)) {
      doubtfulIds.push(id)
    }
  }
  return { siblings, doubtfulIds }
}

/** Whether nothing but somebody's word makes them a sibling, and no parent speaks against it. */
const isOnlyWritten = ({ joiningParentIds, sharedParentIds }: Sibling) =>
  joiningParentIds.length + sharedParentIds.length === 0