import { isPerson, placeKey, type TreeLayout } from "./tree-layout.ts"

/**
 * The ids of the nodes, by the keys of their places. Each says how one gets there from the anchor, because
 * the same person may stand in the tree more than once, and it stays when the tree is laid out anew.
 */
export function findNodeIds(layout: TreeLayout): Map<string, string> {
  const anchorKey = placeKey(layout.middle.anchor)
  const ids = new Map([[anchorKey, "tree-anchor"]])
  const toId = (nextKey: string, kinship: "child" | "parent", id: string) =>
    nextKey === anchorKey
      ? `tree-${kinship}-${id}`
      : `${ids.get(nextKey)}_${id}`

  for (const { child, places } of layout.ancestors.flatMap(
    ({ couples }) => couples
  )) {
    for (const place of places.filter(isPerson)) {
      const id = toId(placeKey(child), "parent", place.person.id)
      ids.set(placeKey(place), id)
    }
  }
  for (const place of layout.descendants.flatMap(({ places }) => places)) {
    const id = toId(placeKey(place.parent), "child", place.person.id)
    ids.set(placeKey(place), id)
  }
  return ids
}