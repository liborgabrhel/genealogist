import { createController } from "remix/router"

import { routes } from "../routes.ts"
import { PageBody } from "../ui/page-body/component.tsx"
import { PageHeader } from "../ui/page-header/component.tsx"
import { PageTitle } from "../ui/page-title/component.tsx"
import { Page } from "../ui/page/component.tsx"
import { chooseTheme } from "./choose-theme.ts"
import { Document } from "./document.tsx"

export default createController(routes, {
  actions: {
    chooseTheme,
    home(context) {
      return context.render(
        <Document title="Přehled">
          <Page>
            <PageHeader>
              <PageTitle>Přehled</PageTitle>
            </PageHeader>
            <PageBody>
              <a href={routes.persons.index.href()}>Osoby</a>
              <a href={routes.photos.index.href()}>Fotky</a>
            </PageBody>
          </Page>
        </Document>
      )
    },
  },
})