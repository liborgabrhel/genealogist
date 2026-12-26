/**
 * What a dialog about a person was opened from, when it was not from their page: the list of persons,
 * the form of the person, the overview of their relationships, or the tree around them. `tree-form` is
 * the form where it lies over the tree itself, so that the way out leads through it back to the tree.
 */
type DialogOrigin = "list" | "form" | "relationships" | "tree" | "tree-form"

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