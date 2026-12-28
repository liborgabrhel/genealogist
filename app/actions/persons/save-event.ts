import { type Database } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import { createEvent, type NewEvent } from "../../data/new-event.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type Message } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { checkNewEvent } from "./check-new-event.ts"
import { describeSavedEvent } from "./saved-event-message.ts"

type Outcome =
  | { kind: "saved"; id: string; message: Message }
  | { kind: "invalid"; errors: FieldErrors }
  /** Somebody chosen has been deleted since the form was opened. */
  | { kind: "missing-person" }
  /** The database would not take it, so the same form can be sent again. */
  | { kind: "refused"; reason: string }

/**
 * Checks an event against the archive and saves it, in one transaction, so that nothing another window
 * saves comes between the two, nor before what is said of it.
 *
 * @param personId The person of the page, who stays in the form when the event has them.
 */
export async function saveEvent(
  database: Database,
  event: NewEvent,
  personId: string
): Promise<Outcome> {
  let outcome: Outcome | undefined
  const reason = await refuseSave(() =>
    runTransaction(database, async (transaction) => {
      const errors = await checkNewEvent(transaction, event)
      if (errors === undefined) outcome = { kind: "missing-person" }
      else if (Object.keys(errors).length > 0) {
        outcome = { errors, kind: "invalid" }
      } else {
        const id = await createEvent(transaction, event)
        const isKept = [...event.ownerIds, ...event.relatedIds].includes(
          personId
        )
        const message = await describeSavedEvent(
          transaction,
          id,
          isKept ? personId : undefined
        )
        outcome = { id, kind: "saved", message }
      }
    })
  )
  return reason === undefined ? outcome! : { kind: "refused", reason }
}