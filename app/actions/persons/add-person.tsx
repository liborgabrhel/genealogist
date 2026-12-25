import { type Database } from "remix/data-table"
import { createAction } from "remix/router"

import { listEventTypes } from "../../data/event-types.server.ts"
import { listEvents } from "../../data/events.server.ts"
import { findPersonList } from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { AddPersonPage } from "./add-person-page.tsx"
import { parsePersonForm, readPersonValues } from "./person-form.ts"
import { hrefToList, readPersonsView } from "./persons-view.ts"
import { savePerson } from "./save-person.ts"

/** The list under the form, and what the form offers of what is in the archive. */
async function readPage(database: Database, url: URL) {
  const types = await listEventTypes(database)
  return {
    events: await listEvents(database),
    eventTypes: types.map(({ name }) => name),
    persons: await findPersonList(database, readPersonsView(url)),
  }
}

/** Shows the empty form. */
export const openPersonForm = createAction(
  routes.persons.add,
  async ({ database, render, url }) =>
    render(<AddPersonPage {...await readPage(database, url)} />)
)

/** Saves the person, or returns the form with what is wrong with it. */
export const submitPersonForm = createAction(
  routes.persons.create,
  async ({ database, formData, render, url }) => {
    const { errors, person } = parsePersonForm(formData)
    const outcome =
      person === undefined ? undefined : await savePerson(database, person)

    if (person !== undefined && outcome?.kind === "saved") {
      const name = writePersonName(person.firstName, person.lastName)
      return redirectWithMessage(hrefToList(readPersonsView(url)), {
        text: `Uloženo — nová osoba ${name}`,
        tone: "info",
      })
    }

    const isRefused = outcome?.kind === "refused"
    return render(
      <AddPersonPage
        {...await readPage(database, url)}
        canRetry={isRefused}
        errors={{ ...errors, ...outcome?.errors }}
        values={readPersonValues(formData)}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)