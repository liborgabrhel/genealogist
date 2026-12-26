import { createAction } from "remix/router"

import { findPersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { readPersonsView } from "./persons-view.ts"
import { RelationshipsPage } from "./relationships-page.tsx"

/** Shows the relationships of a person (14b). */
export const showRelationships = createAction(
  routes.persons.relationships,
  async ({ database, params, render, url }) => {
    const { personId: id } = params
    const profile = await findPersonProfile(database, id)
    if (profile === null) {
      return renderMissingRecord({ render }, { id, kind: "person" })
    }
    return render(
      <RelationshipsPage profile={profile} view={readPersonsView(url)} />
    )
  }
)