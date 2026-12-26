import { createAction } from "remix/router"

import { runTransaction } from "../../data/database.server.ts"
import {
  type Deletion,
  deletePerson,
  summarizeDeletion,
} from "../../data/person-deletion.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { refuseSave } from "../refuse-save.ts"
import { DeletePersonPage } from "./delete-person-page.tsx"
import { isOpenedFrom } from "./dialog-origin.ts"
import { hrefToList, readPersonsView, toSearchParams } from "./persons-view.ts"

/** Asks whether to delete the person and says what goes with them (12d). */
export const askToDeletePerson = createAction(
  routes.persons.askToDelete,
  (context) => renderQuestion(context, context.params.personId)
)

/** Deletes the person and offers the way back, or asks again when the database refused it. */
export const submitDeletion = createAction(
  routes.persons.delete,
  async (context) => {
    const { database, params, url } = context
    const { personId: id } = params
    let deletion: Deletion | null = null
    const refusal = await refuseSave(async () => {
      deletion = await runTransaction(database, (transaction) =>
        deletePerson(transaction, id)
      )
    }, "Smazat")
    if (refusal !== undefined) return renderQuestion(context, id, refusal)
    if (deletion === null) {
      return renderMissingRecord(context, { id, kind: "person" })
    }

    const view = readPersonsView(url)
    const { changeId, person } = deletion as Deletion
    const { first_name, last_name } = person
    return redirectWithMessage(hrefToList(view), {
      action: {
        label: "Vrátit",
        path: routes.persons.restore.href(
          { changeId },
          { searchParams: toSearchParams(view) }
        ),
      },
      text: `Smazáno — osoba ${writePersonName(first_name, last_name)}`,
      tone: "success",
    })
  }
)

async function renderQuestion(
  { database, render, url }: Pick<AppContext, "database" | "render" | "url">,
  id: string,
  refusal?: string
) {
  const profile = await findPersonProfile(database, id)
  if (profile === null) {
    return renderMissingRecord({ render }, { id, kind: "person" })
  }
  return render(
    <DeletePersonPage
      isFromForm={isOpenedFrom(url, "form")}
      profile={profile}
      refusal={refusal}
      summary={await summarizeDeletion(database, id)}
      view={readPersonsView(url)}
    />,
    { status: refusal === undefined ? 200 : 503 }
  )
}