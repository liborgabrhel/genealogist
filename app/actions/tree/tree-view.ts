import { type TreeRange } from "../../data/family-tree.server.ts"
import { routes } from "../../routes.ts"

/** What somebody has chosen to see in a tree, whoever it is around. */
export type TreeView = TreeRange & {
  /** The lines of the ancestors and the descendants are thick and green (11ab). */
  areLinesThick: boolean
  /** Whoever misses a first name or a year has a mark (11aa). */
  isIncompleteMarked: boolean
  /** Whoever has no recorded parent has a mark (11aa). */
  isParentlessMarked: boolean
}

/** The tree as it is opened. */
export const DEFAULT_TREE_VIEW: TreeView = {
  ancestors: 2,
  descendants: 1,
  areLinesThick: true,
  isIncompleteMarked: false,
  isParentlessMarked: false,
}

/** With one more generation down the widest row of a large archive would be a hundred nodes. */
export const LARGEST_RANGE: TreeRange = { ancestors: 4, descendants: 3 }

/** Reads the view from the address. What makes no sense there is the default. */
export function readTreeView({ searchParams }: URL): TreeView {
  const readGenerations = (side: keyof TreeRange) => {
    const generations = Number(searchParams.get(side))
    const isInRange =
      Number.isInteger(generations) &&
      generations >= 1 &&
      generations <= LARGEST_RANGE[side]
    return isInRange ? generations : DEFAULT_TREE_VIEW[side]
  }
  return {
    ancestors: readGenerations("ancestors"),
    descendants: readGenerations("descendants"),
    areLinesThick: searchParams.get("lines") !== "thin",
    isIncompleteMarked: searchParams.get("incomplete") === "marked",
    isParentlessMarked: searchParams.get("parentless") === "marked",
  }
}

/**
 * The view as the parameters of an address, without what is the default. Every link to another tree and
 * every dialog over this one carries them, so that somebody goes on in the tree they have chosen.
 */
export function toTreeViewParams(view: TreeView): Record<string, string> {
  const { ancestors, descendants } = DEFAULT_TREE_VIEW
  return {
    ...(view.ancestors !== ancestors && { ancestors: String(view.ancestors) }),
    ...(view.descendants !== descendants && {
      descendants: String(view.descendants),
    }),
    ...(!view.areLinesThick && { lines: "thin" }),
    ...(view.isParentlessMarked && { parentless: "marked" }),
    ...(view.isIncompleteMarked && { incomplete: "marked" }),
  }
}

/** The address of the tree around a person. */
export const hrefToTree = (treePersonId: string, view: TreeView): string =>
  routes.tree.index.href(
    { treePersonId },
    { searchParams: toTreeViewParams(view) }
  )