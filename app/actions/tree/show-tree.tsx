import { createAction } from "remix/router"

import { findFamilyTree } from "../../data/family-tree.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { toTreePersonCookie } from "../../utils/tree-person.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { TreePage } from "./tree-page.tsx"

/** Shows the tree around a person (11a) and keeps whose it was, for the way back from the panel. */
export const showTree = createAction(
  routes.tree.index,
  async ({ database, params, render, request }) => {
    const { treePersonId: id } = params
    const tree = await findFamilyTree(database, id)
    const profile = await findPersonProfile(database, id)
    if (tree === null || profile === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    return render(
      <TreePage
        isAnchorFocused={isFromTree(request)}
        profile={profile}
        tree={tree}
      />,
      { headers: { "Set-Cookie": toTreePersonCookie(id) } }
    )
  }
)

/** From anywhere else the page is new, and is read from its title. */
function isFromTree(request: Request): boolean {
  const path = URL.parse(request.headers.get("Referer") ?? "")?.pathname
  return path?.startsWith(`${routes.tree.open.href()}/`) ?? false
}