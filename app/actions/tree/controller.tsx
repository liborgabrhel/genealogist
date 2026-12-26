import { createController } from "remix/router"

import { isPersonKnown } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"
import { renderMissingRecord } from "../missing-record.tsx"

export default createController(routes.tree, {
  actions: {
    async index(context) {
      const { treePersonId } = context.params
      if (!(await isPersonKnown(context.database, treePersonId))) {
        return renderMissingRecord(context, {
          id: treePersonId,
          kind: "person",
        })
      }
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
  },
})