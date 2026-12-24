import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import {
  createPerson,
  findMissingEvents,
  listEvents,
} from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { AddPersonPage } from "./add-person-page.tsx"
import { parsePersonForm, readPersonValues } from "./person-form.ts"

/** Shows the empty form. */
export const openPersonForm = createAction(
  routes.persons.add,
  async ({ database, render }) =>
    render(<AddPersonPage events={await listEvents(database)} />)
)

/** Saves the person, or returns the form with what is wrong with it. */
export const submitPersonForm = createAction(
  routes.persons.create,
  async ({ database, formData, render }) => {
    const { errors, person } = parsePersonForm(formData)

    if (person !== undefined) {
      const missing = await findMissingEvents(database, person.eventsToConnect)
      if (missing.length === 0) {
        await createPerson(database, person)
        return redirect(routes.persons.index.href(), 303)
      }
      errors[""] = ["Některá z vybraných událostí už neexistuje"]
    }

    return render(
      <AddPersonPage
        errors={errors}
        events={await listEvents(database)}
        values={readPersonValues(formData)}
      />,
      { status: 400 }
    )
  }
)