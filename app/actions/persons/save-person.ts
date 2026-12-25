import { type Database } from "remix/data-table"

import { runTransaction } from "../../data/database.server.ts"
import { findPerson, updatePerson } from "../../data/person-record.server.ts"
import { createPerson, type NewPerson } from "../../data/persons.server.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { refuseSave } from "../refuse-save.ts"
import { checkEvents } from "./check-events.ts"

type Outcome = {
  errors: FieldErrors
  /**
   * Whether it is in the archive. A `refused` one the database would not take, so the same form can be
   * sent again; a `missing` one somebody has deleted since the form was opened.
   */
  kind: "saved" | "invalid" | "refused" | "missing"
}

/**
 * Checks a person against the archive and saves them, in one transaction, so that nothing another
 * window saves comes between the two.
 *
 * @param personId The person to write over; without it a new one is made.
 */
export async function savePerson(
  database: Database,
  person: NewPerson,
  personId?: string
): Promise<Outcome> {
  let outcome: Outcome = { errors: {}, kind: "saved" }

  const refusal = await refuseSave(() =>
    runTransaction(database, async (transaction) => {
      const recorded =
        personId === undefined
          ? undefined
          : await findPerson(transaction, personId)
      if (recorded === null) {
        outcome = { errors: {}, kind: "missing" }
        return
      }
      const errors = await checkEvents(transaction, person, recorded)
      if (Object.keys(errors).length > 0) {
        outcome = { errors, kind: "invalid" }
        return
      }
      await (recorded === undefined
        ? createPerson(transaction, person)
        : updatePerson(transaction, recorded, person))
    })
  )
  return refusal === undefined
    ? outcome
    : { errors: { "": [refusal] }, kind: "refused" }
}