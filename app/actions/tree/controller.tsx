import { createController } from "remix/router"

import { isPersonKnown } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { PageBody } from "../../ui/page-body/component.tsx"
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
    async detail(context) {
      const { detailPersonId, treePersonId } = context.params
      for (const id of [treePersonId, detailPersonId]) {
        if (!(await isPersonKnown(context.database, id))) {
          return renderMissingRecord(context, { id, kind: "person" })
        }
      }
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