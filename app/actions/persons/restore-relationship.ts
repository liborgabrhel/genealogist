import { createAction } from "remix/router"

import {
  findDeletedId,
  type RelationshipRestoration,
  restoreRelationship,
} from "../../data/relationship-deletion.server.ts"
import { persons } from "../../data/tables.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import {
  hrefToList,
  hrefToRelationships,
  readPersonsView,
} from "./persons-view.ts"
import { writeRelationshipRestoration } from "./relationship-deletion-sentences.ts"
import { toRelationshipElementId } from "./relationship-groups.ts"
import { TOO_LATE } from "./restoration-sentences.ts"

/**
 * Brings a deleted relationship back, on the way back that the message after the deletion offered
 * (14y). The overview it was deleted in is gone when its person is.
 */
export const submitRelationshipRestoration = createAction(
  routes.persons.restoreRelationship,
  async ({ database, params, url }) => {
    const { changeId, personId } = params
    const view = readPersonsView(url)
    const path = url.pathname + url.search
    let restoration: RelationshipRestoration | null = null
    const refusal = await refuseSave(async () => {
      restoration = await restoreRelationship(database, changeId)
    }, "Vrátit")

    const isPersonKnown = (await database.find(persons, personId)) !== null
    const page = isPersonKnown
      ? hrefToRelationships(personId, view)
      : hrefToList(view)
    if (refusal !== undefined) {
      const id = await findDeletedId(database, changeId)
      return redirectWithMessage(page, {
        action: {
          ...(id !== null && { focusId: toRelationshipElementId(id) }),
          label: "Zkusit znovu",
          path,
        },
        text: refusal,
        tone: "danger",
      })
    }
    return redirectWithMessage(
      page,
      restoration === null
        ? TOO_LATE
        : writeRelationshipRestoration(restoration, path)
    )
  }
)