import { createController } from "remix/router"

import { listPersons } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { Document } from "../document.tsx"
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

    edit({ render }) {
      return render(
        <Document>
          <section>
            <h2>Edit Person</h2>
          </section>
        </Document>
      )
    },
  },
})