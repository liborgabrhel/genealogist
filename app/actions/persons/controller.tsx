import { createController } from "remix/router"

import { listPersons } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { openPersonForm, submitPersonForm } from "./add-person.tsx"
import { openPerson, submitPerson } from "./edit-person.tsx"
import { PersonsPage } from "./persons-page.tsx"

export default createController(routes.persons, {
  actions: {
    async index({ database, render }) {
      const persons = await listPersons(database, "last_name")
      return render(<PersonsPage persons={persons} />)
    },

    add: openPersonForm,
    create: submitPersonForm,
    edit: openPerson,
    update: submitPerson,
  },
})