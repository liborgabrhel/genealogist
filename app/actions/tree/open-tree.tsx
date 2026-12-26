import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { findLastEditedPersonId } from "../../data/last-edited-person.server.ts"
import { isPersonKnown } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { readTreePersonId } from "../../utils/tree-person.ts"
import { EmptyTreePage } from "./empty-tree-page.tsx"

/**
 * Leads to the tree this browser showed last, or to the one of whoever was edited last when there is none
 * or the person is gone.
 */
export const openTree = createAction(
  routes.tree.open,
  async ({ database, render, request }) => {
    const shownId = readTreePersonId(request)
    const treePersonId =
      shownId !== undefined && (await isPersonKnown(database, shownId))
        ? shownId
        : await findLastEditedPersonId(database)
    if (treePersonId === undefined) return render(<EmptyTreePage />)
    return redirect(routes.tree.index.href({ treePersonId }))
  }
)