import { type Database } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import {
  correctEvent,
  type EventCorrection,
} from "../../data/event-correction.server.ts"
import { type EventRecord, findEvent } from "../../data/event-record.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type Message } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
import { checkEvent } from "./check-event.ts"
import { describeCorrectedEvent } from "./corrected-event-message.ts"
import { type EventForm } from "./saved-event-message.ts"

type Correction = {
  correction: EventCorrection
  /** Those whom the form asked about one by one, beside whom it says what is wrong with the answer. */
  placedIds: string[]
}

type Outcome =
  | { kind: "saved"; message: Message }
  | { kind: "invalid"; errors: FieldErrors }
  /** It has been deleted since the form was opened. */
  | { kind: "missing" }
  /** Somebody chosen has been deleted since then. */
  | { kind: "missing-person" }
  /** The database would not take it, so the same form can be sent again. */
  | { kind: "refused"; reason: string }

/**
 * Checks a correction of an event against the archive and saves it, in one transaction, so that nothing
 * another window saves comes between the two, nor before what is said of it.
 */
export async function changeEvent(
  database: Database,
  eventId: string,
  correction: Correction,
  form: EventForm
): Promise<Outcome> {
  let outcome: Outcome | undefined
  const reason = await refuseSave(() =>
    runTransaction(database, async (transaction) => {
      outcome = await write(transaction, eventId, correction, form)
    })
  )
  return reason === undefined ? outcome! : { kind: "refused", reason }
}

async function write(
  transaction: Database,
  eventId: string,
  asked: Correction,
  form: EventForm
): Promise<Outcome> {
  const recorded = await findEvent(transaction, eventId)
  if (recorded === undefined) return { kind: "missing" }
  const { correction, placedIds } = keepPlaces(asked, recorded)

  const { ownerIds, relatedIds, unplacedIds } = correction
  const isLinked = [...recorded.ownerIds, ...recorded.relatedIds]
    .concat(recorded.unplacedIds)
    .some((id) => unplacedIds.includes(id))
  // Whoever was to stay without a place has been deleted, and the event would belong to nobody.
  if (ownerIds.length + relatedIds.length === 0 && !isLinked) {
    return { kind: "missing-person" }
  }
  const errors = await checkEvent(transaction, correction, {
    placedIds,
    recorded,
  })
  if (errors === undefined) return { kind: "missing-person" }
  if (Object.keys(errors).length > 0) return { errors, kind: "invalid" }

  const withoutDeathIds = await correctEvent(transaction, recorded, correction)
  const message = await describeCorrectedEvent(
    transaction,
    { recorded, withoutDeathIds },
    form
  )
  return { kind: "saved", message }
}

/**
 * Whoever the form was to leave without a place may have got one in another window. They keep it, and are
 * judged by it as anybody else.
 */
function keepPlaces(
  { correction, placedIds }: Correction,
  recorded: EventRecord
): Correction {
  const { ownerIds, relatedIds, unplacedIds } = correction
  const owners = unplacedIds.filter((id) => recorded.ownerIds.includes(id))
  const related = unplacedIds.filter((id) => recorded.relatedIds.includes(id))
  const placed = [...owners, ...related]
  return {
    correction: {
      ...correction,
      ownerIds: [...ownerIds, ...owners],
      relatedIds: [...relatedIds, ...related],
      unplacedIds: unplacedIds.filter((id) => !placed.includes(id)),
    },
    placedIds: [...placedIds, ...placed],
  }
}