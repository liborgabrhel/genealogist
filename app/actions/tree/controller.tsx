import { createController } from "remix/router"

import { routes } from "../../routes.ts"
import { Document } from "../document.tsx"

export default createController(routes.tree, {
  actions: {
    index(context) {
      return context.render(
        <Document>
          <div>Family Tree</div>
        </Document>
      )
    },
    detail(context) {
      return context.render(
        <Document>
          <div>
            Family Tree
            <div>Person Detail</div>
          </div>
        </Document>
      )
    },
  },
})