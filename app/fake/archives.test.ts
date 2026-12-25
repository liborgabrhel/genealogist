import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { DATE_PRECISIONS, readDateSpan } from "../utils/public/date-text.ts"
import { type FakeArchive } from "./fake-archive.ts"
import { createLargeArchive } from "./large-archive.ts"
import { NOVOTNY_FAMILY } from "./novotny-family.ts"

const ARCHIVES: [string, FakeArchive][] = [
  ["the Novotný family", NOVOTNY_FAMILY],
  ["the large archive", createLargeArchive()],
]

function yearOf(archive: FakeArchive, person: string, type: string) {
  const event = archive.events.find(
    (candidate) => candidate.type === type && candidate.persons.includes(person)
  )
  return event && readDateSpan(event.date)?.start.year
}

describe("the dates of the Novotný family", () => {
  it("have every precision, a year that is estimated and an end", () => {
    const dates = NOVOTNY_FAMILY.events.map(({ date }) => readDateSpan(date)!)
    const precisions = new Set(dates.map(({ start }) => start.precision))

    assert.deepEqual([...precisions].sort(), [...DATE_PRECISIONS].sort())
    for (const isEstimated of [true, false]) {
      assert.ok(
        dates.some(
          ({ start }) =>
            start.precision === "unknown" &&
            (start.year !== undefined) === isEstimated
        )
      )
    }
    assert.ok(dates.some(({ end }) => end !== null))
  })
})

for (const [name, archive] of ARCHIVES) {
  describe(name, () => {
    it("has every parent born before the child", () => {
      for (const { key, parents } of archive.persons) {
        for (const parent of parents) {
          const parentYear = yearOf(archive, parent, "birth")!
          const childYear = yearOf(archive, key, "birth")!
          assert.ok(childYear - parentYear >= 15, `${parent} → ${key}`)
        }
      }
    })

    it("has nobody alive with a death and nobody dead without one, unless nothing is known", () => {
      for (const { isAlive, key } of archive.persons) {
        const isKnown = archive.events.some(({ persons }) =>
          persons.includes(key)
        )
        if (!isKnown) continue
        const hasDeath = archive.events.some(
          (event) => event.type === "death" && event.persons.includes(key)
        )
        assert.equal(hasDeath, !isAlive, key)
      }
    })

    it("has nobody dead before their birth", () => {
      for (const { key } of archive.persons) {
        const death = yearOf(archive, key, "death")
        if (death === undefined) continue
        assert.ok(death >= yearOf(archive, key, "birth")!, key)
      }
    })
  })
}