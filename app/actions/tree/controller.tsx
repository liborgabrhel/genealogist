import { createController } from "remix/router"

import { routes } from "../../routes.ts"
import { openTree } from "./open-tree.tsx"
import { showTree } from "./show-tree.tsx"

export default createController(routes.tree, {
  actions: { index: showTree, open: openTree },
})