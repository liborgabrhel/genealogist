import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import {
  createPerson,
  findMissingEvents,
  listEvents,
  listPersons,
} from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { Document } from "../document.tsx"
import { AddPersonPage } from "./add-person-page.tsx"
import { parsePersonForm, readPersonValues } from "./person-form.ts"
import { PersonsPage } from "./persons-page.tsx"

export default createController(routes.persons, {
  actions: {
    async index({ db, render }) {
      return render(<PersonsPage persons={await listPersons(db)} />)
    },

    async add({ db, render }) {
      return render(<AddPersonPage events={await listEvents(db)} />)
    },

    async create({ db, formData, render }) {
      const parsed = parsePersonForm(formData)

      if (parsed.person !== undefined) {
        const { eventsToConnect } = parsed.person
        const missing = await findMissingEvents(db, eventsToConnect)
        if (missing.length === 0) {
          await createPerson(db, parsed.person)
          return redirect(routes.persons.index.href(), 303)
        }
        parsed.errors[""] = ["A selected event no longer exists"]
      }

      return render(
        <AddPersonPage
          errors={parsed.errors}
          events={await listEvents(db)}
          values={readPersonValues(formData)}
        />,
        { status: 400 }
      )
    },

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