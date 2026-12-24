import { createController } from "remix/router"

import { routes } from "../routes.ts"
import { Page } from "../ui/page/component.tsx"
import { chooseTheme } from "./choose-theme.ts"
import { Document } from "./document.tsx"

export default createController(routes, {
  actions: {
    chooseTheme,
    home(context) {
      return context.render(
        <Document>
          <Page>
            <a href={routes.persons.index.href()}>Persons</a>
            <a href={routes.photos.index.href()}>Photos</a>
          </Page>
        </Document>
      )
    },
  },
})