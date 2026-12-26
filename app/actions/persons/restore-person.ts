import { createAction } from "remix/router"

import { runTransaction } from "../../data/database.server.ts"
import {
  type Restoration,
  restorePerson,
} from "../../data/person-deletion.server.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { hrefToList, readPersonsView } from "./persons-view.ts"
import { writeRestoration } from "./restoration-sentences.ts"

/** Brings a deleted person back, on the way back that the message after the deletion offered (12d). */
export const submitRestoration = createAction(
  routes.persons.restore,
  async ({ database, params, url }) => {
    const { changeId } = params
    const view = readPersonsView(url)
    const list = hrefToList(view)
    let restoration: Restoration | null = null
    const refusal = await refuseSave(async () => {
      restoration = await runTransaction(database, (transaction) =>
        restorePerson(transaction, changeId)
      )
    }, "Vrátit")

    if (refusal !== undefined) {
      return redirectWithMessage(list, {
        action: { label: "Zkusit znovu", path: url.pathname + url.search },
        text: refusal,
        tone: "danger",
      })
    }
    return redirectWithMessage(list, writeRestoration(restoration, view))
  }
)