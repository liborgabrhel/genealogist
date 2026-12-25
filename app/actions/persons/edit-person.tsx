import { createAction } from "remix/router"

import { findPersonList } from "../../data/person-list.server.ts"
import { findLives } from "../../data/person-lives.server.ts"
import { findPerson } from "../../data/person-record.server.ts"
import { findPersonRoles } from "../../data/person-roles.server.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { EditPersonPage } from "./edit-person-page.tsx"
import {
  parsePersonForm,
  readPersonValues,
  toPersonValues,
} from "./person-form.ts"
import { hrefToList, readPersonsView } from "./persons-view.ts"
import { savePerson } from "./save-person.ts"

/** Shows the form with what the archive has. */
export const openPerson = createAction(
  routes.persons.edit,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const person = await findPerson(database, id)
    if (person === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const lives = await findLives(database, [id])
    const roles = await findPersonRoles(database, [id])
    return render(
      <EditPersonPage
        person={person}
        persons={await findPersonList(database, readPersonsView(url))}
        role={roles.get(id)}
        values={toPersonValues(person, lives.get(id)?.state.kind === "living")}
      />
    )
  }
)

/** Saves the changes, or returns the form with what is wrong with it. */
export const submitPerson = createAction(
  routes.persons.update,
  async ({ database, formData, params, render, url }) => {
    const { personId: id } = params
    const { errors, person: change } = parsePersonForm(formData)
    const outcome =
      change === undefined ? undefined : await savePerson(database, change, id)

    if (change !== undefined && outcome?.kind === "saved") {
      const name = writePersonName(change.firstName, change.lastName)
      return redirectWithMessage(hrefToList(readPersonsView(url)), {
        text: `Uloženo — osoba ${name}`,
        tone: "info",
      })
    }

    const person = await findPerson(database, id)
    if (person === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const isRefused = outcome?.kind === "refused"
    const roles = await findPersonRoles(database, [id])
    return render(
      <EditPersonPage
        canRetry={isRefused}
        errors={{ ...errors, ...outcome?.errors }}
        isUnsaved
        person={person}
        persons={await findPersonList(database, readPersonsView(url))}
        role={roles.get(id)}
        values={readPersonValues(formData, person.gender)}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)