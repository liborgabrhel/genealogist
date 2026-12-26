import { createAction } from "remix/router"

import { findPersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { PersonPage } from "./person-page.tsx"
import { readPersonsView } from "./persons-view.ts"

/** Shows the page of a person (13c). */
export const showPerson = createAction(
  routes.persons.show,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const profile = await findPersonProfile(database, id)
    if (profile === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    return render(<PersonPage profile={profile} view={readPersonsView(url)} />)
  }
)