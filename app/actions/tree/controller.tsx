import { createController } from "remix/router"

import { routes } from "../../routes.ts"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"

export default createController(routes.tree, {
  actions: {
    index(context) {
      return context.render(
        <Document title="Rodokmen">
          <Page>
            <PageHeader>
              <PageTitle>Rodokmen</PageTitle>
            </PageHeader>
          </Page>
        </Document>
      )
    },
    detail(context) {
      return context.render(
        <Document title="Rodokmen">
          <Page>
            <PageHeader>
              <PageTitle>Rodokmen</PageTitle>
            </PageHeader>
            <PageBody>
              <p>Detail osoby</p>
            </PageBody>
          </Page>
        </Document>
      )
    },
  },
})