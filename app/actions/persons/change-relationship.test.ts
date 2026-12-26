import * as assert from "remix/assert"
import { rawSql } from "remix/data-table"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "../../data/database.server.ts"
import { relationships } from "../../data/tables.ts"
import { EMPTY_ARCHIVE, type FakeArchive } from "../../fake/fake-archive.ts"
import { birth } from "../../fake/fake-life.ts"
import { writeArchive } from "../../fake/write-archive.server.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"
import { writeWarningKey } from "../../utils/relationship-warnings.ts"
import { changeRelationship } from "./change-relationship.ts"

describe("changing a relationship", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons with the keys of their parents. */
  const write = (
    parents: Record<string, string[]>,
    rest: Partial<FakeArchive> = {}
  ) =>
    writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      persons: Object.entries(parents).map(([key, parentKeys]) => ({
        key,
        lastName: key,
        isAlive: false,
        parents: parentKeys,
      })),
      ...rest,
    })

  const findId = async (
    relativeId: string,
    type: RelationshipType,
    personId: string
  ) =>
    (await connection.database.findOne(relationships, {
      where: {
        source_person_id: relativeId,
        target_person_id: personId,
        type,
      },
    }))!.id

  const change = (
    id: string,
    type: RelationshipType,
    note: string | null = null,
    confirmedWarnings?: string[]
  ) =>
    changeRelationship(
      connection.database,
      id,
      { note, type },
      confirmedWarnings
    )

  /** Every row by its id, as "source type target: note". */
  const readRows = async () => {
    const rows = await connection.database.query(relationships).all()
    return new Map(
      rows.map(({ id, note, source_person_id, target_person_id, type }) => [
        id,
        `${source_person_id} ${type} ${target_person_id}: ${note}`,
      ])
    )
  }

  it("changes both sides, and the row stays with its person", async () => {
    await write(
      { adam: [], eva: [] },
      { relationships: [["adam", "spouse", "eva"]] }
    )
    const id = await findId("adam", "spouse", "eva")
    const otherId = await findId("eva", "spouse", "adam")

    assert.equal((await change(id, "ex-spouse", "Rozvod.")).kind, "saved")
    assert.deepEqual(
      await readRows(),
      new Map([
        [id, "adam ex-spouse eva: Rozvod."],
        [otherId, "eva ex-spouse adam: Rozvod."],
      ])
    )
  })

  it("turns a parent into a child of the same two", async () => {
    await write({ adam: [], eva: ["adam"] })
    const id = await findId("adam", "parent", "eva")

    assert.equal((await change(id, "child")).kind, "saved")
    assert.equal((await readRows()).get(id), "adam child eva: null")
  })

  it("asks nothing about a note", async () => {
    // Somebody confirmed long ago that she is younger than her child.
    await write(
      { eva: [], adam: ["eva"] },
      { events: [birth("eva", "1950"), birth("adam", "1920")] }
    )
    const id = await findId("eva", "parent", "adam")

    const outcome = await change(id, "parent", "Podle matriky.")
    assert.equal(outcome.kind, "saved")
    assert.deepEqual(outcome.kind === "saved" && outcome.notes, [])
    assert.equal((await readRows()).get(id), "eva parent adam: Podle matriky.")
  })

  it("saves what is unlikely once it is confirmed", async () => {
    await write(
      { eva: [], adam: [] },
      {
        events: [birth("eva", "1950"), birth("adam", "1920")],
        relationships: [["eva", "sibling", "adam"]],
      }
    )
    const id = await findId("eva", "sibling", "adam")
    const before = await readRows()

    const outcome = await change(id, "parent")
    assert.equal(outcome.kind, "unconfirmed")
    assert.deepEqual(await readRows(), before)

    const keys =
      outcome.kind === "unconfirmed"
        ? outcome.warnings.map(writeWarningKey)
        : []
    assert.equal((await change(id, "parent", null, keys)).kind, "saved")
    assert.equal((await readRows()).get(id), "eva parent adam: null")
  })

  it("is refused by a circle and by another relationship, and leaves it as it was", async () => {
    await write(
      { josef: [], anna: ["josef"], petr: ["anna"] },
      {
        relationships: [
          ["petr", "step-child", "josef"],
          ["petr", "step-parent", "josef"],
        ],
      }
    )
    const id = await findId("petr", "step-child", "josef")
    const before = await readRows()

    const circle = await change(id, "parent")
    assert.deepEqual(circle.kind === "unfit" && circle.refusal, {
      reason: "cycle",
      line: ["josef", "anna", "petr"],
    })
    const duplicate = await change(id, "step-parent")
    assert.deepEqual(duplicate.kind === "unfit" && duplicate.refusal, {
      reason: "duplicate",
      type: "step-parent",
      isDerived: false,
    })
    assert.deepEqual(await readRows(), before)
  })

  it("says that the relationship is gone, or that the database refused it", async () => {
    await write({ adam: [], eva: ["adam"] })
    assert.deepEqual(await change("nothing", "child"), { kind: "missing" })

    await connection.database.exec(
      rawSql(
        "CREATE TRIGGER no_rows BEFORE INSERT ON relationships BEGIN SELECT RAISE(ABORT, 'No.'); END"
      )
    )
    const id = await findId("adam", "parent", "eva")
    const before = await readRows()
    assert.equal((await change(id, "child")).kind, "refused")
    assert.deepEqual(await readRows(), before)
  })
})