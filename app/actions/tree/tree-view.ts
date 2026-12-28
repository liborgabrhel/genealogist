import { type TreeRange } from "../../data/family-tree.server.ts"
import { routes } from "../../routes.ts"

/** What somebody has chosen to see in a tree, whoever it is around. */
export type TreeView = TreeRange

/** The tree as it is opened. */
export const DEFAULT_TREE_VIEW: TreeView = { ancestors: 2, descendants: 1 }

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
  }
}

/** The address of the tree around a person. */
export const hrefToTree = (treePersonId: string, view: TreeView): string =>
  routes.tree.index.href(
    { treePersonId },
    { searchParams: toTreeViewParams(view) }
  )