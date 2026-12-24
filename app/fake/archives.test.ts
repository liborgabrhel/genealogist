import * as assert from "remix/assert"
import { describe, it } from "remix/test"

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
  return event?.date ? Number(event.date.slice(0, 4)) : undefined
}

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

    it("has nobody alive with a death and nobody dead without one", () => {
      for (const { isAlive, key } of archive.persons) {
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