import { inList } from "remix/data-table"
import { createAction } from "remix/router"

import { runTransaction } from "../../data/database.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import {
  deleteRelationship,
  type RelationshipDeletion,
} from "../../data/relationship-deletion.server.ts"
import { findRelationship } from "../../data/relationships.server.ts"
import { findSiblingChanges } from "../../data/sibling-changes.server.ts"
import { persons } from "../../data/tables.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { readText } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { refuseSave } from "../refuse-save.ts"
import {
  ASKED_VERSION,
  DeleteRelationshipPage,
} from "./delete-relationship-page.tsx"
import {
  hrefToRelationships,
  hrefToRestoration,
  readPersonsView,
} from "./persons-view.ts"
import { writeDeletedRelationship } from "./relationship-deletion-sentences.ts"
import { toRelationshipElementId } from "./relationship-groups.ts"

/** Asks whether to delete the relationship and says what else changes with it (14x). */
export const askToDeleteRelationship = createAction(
  routes.persons.askToDeleteRelationship,
  (context) => renderQuestion(context, context.params.relationshipId)
)

/**
 * Deletes the relationship from both sides and offers the way back. It asks again when the database
 * refused it, and when the relationship is not the one that was asked about any more.
 */
export const submitRelationshipDeletion = createAction(
  routes.persons.deleteRelationship,
  async (context) => {
    const { database, formData, params, url } = context
    const { relationshipId: id } = params
    let deletion: RelationshipDeletion | "changed" | null = null
    const refusal = await refuseSave(async () => {
      deletion = await runTransaction(database, async (transaction) => {
        const stored = await findRelationship(transaction, id)
        const askedVersion = readText(formData, ASKED_VERSION)
        if (stored !== null && stored.updatedAt !== askedVersion) {
          return "changed"
        }
        return deleteRelationship(transaction, id)
      })
    }, "Smazat")
    if (refusal !== undefined) {
      return renderQuestion(context, id, { refusal, status: 503 })
    }
    if (deletion === "changed") {
      return renderQuestion(context, id, { status: 409 })
    }
    if (deletion === null) {
      return renderMissingRecord(context, { id, kind: "relationship" })
    }

    const view = readPersonsView(url)
    const { changeId, personId, relativeId } = deletion as RelationshipDeletion
    const people = await database
      .query(persons)
      .where(inList("id", [personId, relativeId]))
      .all()
    return redirectWithMessage(hrefToRelationships(personId, view), {
      action: {
        focusId: toRelationshipElementId(id),
        label: "Vrátit",
        path: hrefToRestoration(changeId, personId, view),
      },
      text: writeDeletedRelationship(
        deletion,
        new Map(people.map((person) => [person.id, person]))
      ),
      tone: "success",
    })
  }
)

async function renderQuestion(
  { database, render, url }: Pick<AppContext, "database" | "render" | "url">,
  id: string,
  { refusal, status = 200 }: { refusal?: string; status?: number } = {}
) {
  const relationship = await findRelationship(database, id)
  const profile =
    relationship && (await findPersonProfile(database, relationship.personId))
  if (relationship === null || profile === null) {
    return renderMissingRecord({ render }, { id, kind: "relationship" })
  }
  return render(
    <DeleteRelationshipPage
      askedVersion={relationship.updatedAt}
      profile={profile}
      refusal={refusal}
      relationshipId={id}
      siblingChanges={await findSiblingChanges(database, relationship)}
      view={readPersonsView(url)}
    />,
    { status }
  )
}