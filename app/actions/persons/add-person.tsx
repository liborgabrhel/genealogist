import { type Database } from "remix/data-table"
import { createAction } from "remix/router"

import { listEventTypes } from "../../data/event-types.server.ts"
import { listEvents } from "../../data/events.server.ts"
import { createPerson } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { AddPersonPage } from "./add-person-page.tsx"
import { checkEvents } from "./check-events.ts"
import { parsePersonForm, readPersonValues } from "./person-form.ts"

/** What the form offers of what is in the archive. */
async function readOffer(database: Database) {
  const types = await listEventTypes(database)
  return {
    events: await listEvents(database),
    eventTypes: types.map(({ name }) => name),
  }
}

/** Shows the empty form. */
export const openPersonForm = createAction(
  routes.persons.add,
  async ({ database, render }) =>
    render(<AddPersonPage {...await readOffer(database)} />)
)

/** Saves the person, or returns the form with what is wrong with it. */
export const submitPersonForm = createAction(
  routes.persons.create,
  async ({ database, formData, render }) => {
    const { errors, person } = parsePersonForm(formData)
    let isRefused = false

    if (person !== undefined) {
      Object.assign(errors, await checkEvents(database, person))
      if (Object.keys(errors).length === 0) {
        const refusal = await refuseSave(() => createPerson(database, person))
        if (refusal === undefined) {
          return redirectWithMessage(routes.persons.index.href(), {
            text: `Uloženo — nová osoba ${person.firstName} ${person.lastName}`,
            tone: "info",
          })
        }
        errors[""] = [refusal]
        isRefused = true
      }
    }

    return render(
      <AddPersonPage
        canRetry={isRefused}
        {...await readOffer(database)}
        errors={errors}
        values={readPersonValues(formData)}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)