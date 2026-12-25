import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type EventRow, findEventErrors, markSubmitted } from "./event-rows.ts"

const values = {
  name: "",
  type: "",
  date: "",
  place: "",
  note: "",
  isRelated: false,
}
const errors = { "eventsToCreate[0].type": ["Required"] }

describe("the errors of the new events", () => {
  const rows: EventRow[] = markSubmitted([
    { key: 0, values },
    { key: 1, values },
  ])

  it("stay with the row they are about when another one is deleted", () => {
    const [invalid, valid] = rows as [EventRow, EventRow]

    assert.deepEqual(findEventErrors(errors, invalid, "type"), ["Required"])
    // The valid row now stands first, where the deleted one was.
    assert.equal(findEventErrors(errors, valid, "type"), undefined)
  })

  it("are not taken over by a row added since", () => {
    const added = { key: 2, values }

    assert.equal(findEventErrors(errors, added, "type"), undefined)
  })

  it("follow the order of the next submission", () => {
    const [resubmitted] = markSubmitted(rows.slice(1)) as [EventRow]

    assert.deepEqual(findEventErrors(errors, resubmitted, "type"), ["Required"])
  })
})