import { toTreeViewParams, type TreeView } from "../tree/tree-view.ts"

/**
 * What a dialog about a person was opened from, when it was not from their page: the list of persons,
 * the form of the person, the overview of their relationships, the tree around them, or the page of all
 * events. `tree-form` is the form where it lies over the tree itself, so that the way out leads through it
 * back to the tree, and `events-form` the page of all events with the form of a new one open beside them.
 */
type DialogOrigin =
  | "list"
  | "form"
  | "relationships"
  | "tree"
  | "tree-form"
  | "events"
  | "events-form"

const PARAMETER = "from"

/** Whether the dialog at the address goes back there. Every other one goes to the page of the person. */
export function isOpenedFrom(
  { searchParams }: URL,
  origin: DialogOrigin
): boolean {
  return searchParams.get(PARAMETER) === origin
}

/**
 * The origin as a parameter of the address. The form in the dialog is sent with it too, so that one
 * that comes back still knows its way out.
 */
export function toOriginParams(origin: DialogOrigin): Record<string, string> {
  return { [PARAMETER]: origin }
}

const TREE_PARAMETER = "tree"

/**
 * The tree the dialog lies over, as parameters of the address. Whose it is, is named only when it is of
 * somebody else than the dialog is about: an ancestor of the anchor stands in the tree too.
 */
export function toTreeOriginParams(
  treePersonId: string,
  personId: string,
  treeView: TreeView
): Record<string, string> {
  return {
    ...toOriginParams("tree"),
    ...(treePersonId !== personId && { [TREE_PARAMETER]: treePersonId }),
    ...toTreeViewParams(treeView),
  }
}

/** Whose tree the address names, `undefined` when it is of the person the dialog is about. */
export function readTreePersonId(url: URL): string | undefined {
  if (!isOpenedFrom(url, "tree")) return undefined
  return url.searchParams.get(TREE_PARAMETER) ?? undefined
}