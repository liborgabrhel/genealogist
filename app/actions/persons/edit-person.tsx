import { createAction } from "remix/router"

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
import {
  hrefToPersonOrigin,
  readPersonOrigin,
  readPersonOriginKind,
} from "./person-origin.tsx"
import { readPersonsView } from "./persons-view.ts"
import { savePerson } from "./save-person.ts"

/** Shows the form with what the archive has. */
export const openPerson = createAction(
  routes.persons.edit,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const origin = await readPersonOrigin(database, id, url)
    if (origin === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const { life, person } = origin.profile
    return render(
      <EditPersonPage
        origin={origin}
        values={toPersonValues(person, life.state.kind === "living")}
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
      return redirectWithMessage(
        hrefToPersonOrigin(
          readPersonOriginKind(url),
          id,
          readPersonsView(url)
        ),
        { text: `Uloženo — osoba ${name}`, tone: "info" }
      )
    }

    const origin = await readPersonOrigin(database, id, url)
    if (origin === undefined) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    const isRefused = outcome?.kind === "refused"
    return render(
      <EditPersonPage
        canRetry={isRefused}
        errors={{ ...errors, ...outcome?.errors }}
        isUnsaved
        origin={origin}
        values={readPersonValues(formData, origin.profile.person.gender)}
      />,
      { status: isRefused ? 503 : 400 }
    )
  }
)