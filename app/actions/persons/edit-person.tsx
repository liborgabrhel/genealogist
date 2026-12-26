import { createAction } from "remix/router"

import { findPersonProfile } from "../../data/person-profile.server.ts"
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
import { hrefToPerson, readPersonsView } from "./persons-view.ts"
import { savePerson } from "./save-person.ts"

/** Shows the form with what the archive has. */
export const openPerson = createAction(
  routes.persons.edit,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const profile = await findPersonProfile(database, id)
    if (profile === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const { life, person } = profile
    return render(
      <EditPersonPage
        profile={profile}
        values={toPersonValues(person, life.state.kind === "living")}
        view={readPersonsView(url)}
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
      return redirectWithMessage(hrefToPerson(id, readPersonsView(url)), {
        text: `Uloženo — osoba ${name}`,
        tone: "info",
      })
    }

    const profile = await findPersonProfile(database, id)
    if (profile === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const isRefused = outcome?.kind === "refused"
    return render(
      <EditPersonPage
        canRetry={isRefused}
        errors={{ ...errors, ...outcome?.errors }}
        isUnsaved
        profile={profile}
        values={readPersonValues(formData, profile.person.gender)}
        view={readPersonsView(url)}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)