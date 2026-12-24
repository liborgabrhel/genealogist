import { createAction } from "remix/router"

import {
  createPerson,
  findMissingEvents,
  listEvents,
} from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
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
    let isRefused = false

    if (person !== undefined) {
      const missing = await findMissingEvents(database, person.eventsToConnect)
      if (missing.length === 0) {
        const refusal = await refuseSave(() => createPerson(database, person))
        if (refusal === undefined) {
          return redirectWithMessage(routes.persons.index.href(), {
            text: `Uloženo — nová osoba ${person.firstName} ${person.lastName}`,
            tone: "info",
          })
        }
        errors[""] = [refusal]
        isRefused = true
      } else {
        errors[""] = ["Některá z vybraných událostí už neexistuje"]
      }
    }

    return render(
      <AddPersonPage
        canRetry={isRefused}
        errors={errors}
        events={await listEvents(database)}
        values={readPersonValues(formData)}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)