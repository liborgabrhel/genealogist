import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { keepsEntry } from "./keeps-entry.ts"

const keeps = (path: string) =>
  keepsEntry(new URL(path, "http://localhost").href, "svatba")

describe("what keeps the form of a new event", () => {
  it("is the page of it in any shape, and a dialog over it", () => {
    assert.ok(keeps("/events/add-event?eventType=krest&after=svatba"))
    assert.ok(keeps("/events/add-event?page=2&after=svatba#events"))
    assert.ok(keeps("/events/edit-event/krest?from=events-form&after=svatba"))
    assert.ok(
      keeps("/persons/add-relationship/jana?from=events-form&after=svatba")
    )
    assert.ok(
      keepsEntry("http://localhost/events/add-event?layout=list", undefined)
    )
  })

  it("is no other page, nor the form after another save", () => {
    assert.ok(!keeps("/events?after=svatba"))
    assert.ok(!keeps("/persons/jana"))
    assert.ok(!keeps("/events/edit-event/krest"))
    assert.ok(!keeps("/events/add-event"))
    assert.ok(!keeps("/events/add-event?after=krest"))
  })
})