import { createAction } from "remix/router"

import { findFamilyTree } from "../../data/family-tree.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { toTreePersonCookie } from "../../utils/tree-person.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { TreePage } from "./tree-page.tsx"
import { readTreeView } from "./tree-view.ts"

/** Shows the tree around a person (11a) and keeps whose it was, for the way back from the panel. */
export const showTree = createAction(
  routes.tree.index,
  async ({ database, params, render, request, url }) => {
    const { treePersonId: id } = params
    const view = readTreeView(url)
    const tree = await findFamilyTree(database, id, view)
    const profile = await findPersonProfile(database, id)
    if (tree === null || profile === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    return render(
      <TreePage
        isAnchorFocused={isFromAnotherTree(request)}
        profile={profile}
        tree={tree}
        view={view}
      />,
      { headers: { "Set-Cookie": toTreePersonCookie(id) } }
    )
  }
)

/**
 * From anywhere else the page is new, and is read from its title. In the same tree somebody has changed what
 * it shows, and the focus stays on what they did it with.
 */
function isFromAnotherTree({ headers, url }: Request): boolean {
  const path = URL.parse(headers.get("Referer") ?? "")?.pathname
  return (
    path !== undefined &&
    path !== new URL(url).pathname &&
    path.startsWith(`${routes.tree.open.href()}/`)
  )
}