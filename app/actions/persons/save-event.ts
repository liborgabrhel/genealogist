import { type Database } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import { createEvent, type NewEvent } from "../../data/new-event.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type Message } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { checkEvent } from "./check-event.ts"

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
 * @param describe Says what the form it was written in says of it.
 */
export async function saveEvent(
  database: Database,
  event: NewEvent,
  describe: (transaction: Database, eventId: string) => Promise<Message>
): Promise<Outcome> {
  let outcome: Outcome | undefined
  const reason = await refuseSave(() =>
    runTransaction(database, async (transaction) => {
      const errors = await checkEvent(transaction, event)
      if (errors === undefined) outcome = { kind: "missing-person" }
      else if (Object.keys(errors).length > 0) {
        outcome = { errors, kind: "invalid" }
      } else {
        const id = await createEvent(transaction, event)
        const message = await describe(transaction, id)
        outcome = { id, kind: "saved", message }
      }
    })
  )
  return reason === undefined ? outcome! : { kind: "refused", reason }
}