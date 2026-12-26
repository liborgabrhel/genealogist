/*
 * Who is whose sibling, and of what kind, told from the parents and the step-parents alone (14s). It asks
 * for no database, so that a drawing of the whole archive can ask the same about everybody.
 */

import { type SiblingKind } from "./public/relationship-types.ts"

/** Somebody is a parent of the child, or only a step-parent. */
export type ParentLink = { childId: string; isStep: boolean; parentId: string }

export type DerivedSibling = {
  kind: SiblingKind
  /** The parents both have. Stepsiblings have none. */
  sharedParentIds: string[]
  /** Of stepsiblings, whoever is a parent of the one and a step-parent of the other. */
  joiningParentIds: string[]
}

/** The links by the id of each side. */
export type Family = {
  childrenOf: Map<string, string[]>
  parentsOf: Map<string, string[]>
  stepChildrenOf: Map<string, string[]>
  stepParentsOf: Map<string, string[]>
}

export function readFamily(links: ParentLink[]): Family {
  const family: Family = {
    childrenOf: new Map(),
    parentsOf: new Map(),
    stepChildrenOf: new Map(),
    stepParentsOf: new Map(),
  }
  for (const { childId, isStep, parentId } of links) {
    const [children, parents] = isStep
      ? [family.stepChildrenOf, family.stepParentsOf]
      : [family.childrenOf, family.parentsOf]
    add(children, parentId, childId)
    add(parents, childId, parentId)
  }
  return family
}

/**
 * Finds the siblings of a person by their id.
 *
 * Whoever shares a parent is a sibling, and a half-sibling only when that parent is the only one and each
 * of the two has another: while one is missing, it may be the same one. The rest of those who are joined
 * by a parent of the one who is a step-parent of the other are stepsiblings.
 */
export function findSiblings(
  personId: string,
  family: Family
): Map<string, DerivedSibling> {
  const { childrenOf, parentsOf, stepChildrenOf, stepParentsOf } = family
  const parentIds = parentsOf.get(personId) ?? []
  const shared = collect(parentIds, childrenOf)
  shared.delete(personId)

  const siblings = new Map<string, DerivedSibling>()
  for (const [id, sharedParentIds] of shared) {
    const isHalf =
      sharedParentIds.length === 1 &&
      parentIds.length > 1 &&
      (parentsOf.get(id) ?? []).length > 1
    const kind = isHalf ? "half-sibling" : "sibling"
    siblings.set(id, { kind, sharedParentIds, joiningParentIds: [] })
  }

  const joined = collect(stepParentsOf.get(personId) ?? [], childrenOf)
  for (const [id, joiningIds] of collect(parentIds, stepChildrenOf)) {
    joined.set(id, [...new Set([...(joined.get(id) ?? []), ...joiningIds])])
  }
  // A parent or a child is told by that, whoever else joins the two.
  const closer = new Set([
    personId,
    ...parentIds,
    ...(childrenOf.get(personId) ?? []),
  ])
  for (const [id, joiningParentIds] of joined) {
    if (closer.has(id) || siblings.has(id)) continue
    siblings.set(id, {
      kind: "step-sibling",
      sharedParentIds: [],
      joiningParentIds,
    })
  }
  return siblings
}

/** Whom each of the persons leads to, with those of them who do. */
function collect(
  ids: string[],
  next: Map<string, string[]>
): Map<string, string[]> {
  const found = new Map<string, string[]>()
  for (const id of ids) {
    for (const nextId of next.get(id) ?? []) add(found, nextId, id)
  }
  return found
}

function add(map: Map<string, string[]>, key: string, id: string): void {
  const ids = map.get(key)
  if (ids === undefined) map.set(key, [id])
  else if (!ids.includes(id)) ids.push(id)
}