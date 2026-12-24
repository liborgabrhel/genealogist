import { createController } from "remix/router"

import { isPersonKnown, listPersons } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"
import { renderMissingRecord } from "../missing-record.tsx"
import { openPersonForm, submitPersonForm } from "./add-person.tsx"
import { PersonsPage } from "./persons-page.tsx"

export default createController(routes.persons, {
  actions: {
    async index({ database, render }) {
      const persons = await listPersons(database, "last_name")
      return render(<PersonsPage persons={persons} />)
    },

    add: openPersonForm,
    create: submitPersonForm,

    async edit({ database, params, render }) {
      if (!(await isPersonKnown(database, params.personId))) {
        return renderMissingRecord(
          { render },
          { id: params.personId, kind: "person" }
        )
      }
      return render(
        <Document title="Upravit osobu">
          <Page>
            <PageHeader>
              <PageTitle>Upravit osobu</PageTitle>
            </PageHeader>
          </Page>
        </Document>
      )
    },
  },
})