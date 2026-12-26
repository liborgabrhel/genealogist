import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import { EMPTY_ARCHIVE, type FakePerson } from "../fake/fake-archive.ts"
import { birth } from "../fake/fake-life.ts"
import { writeArchive } from "../fake/write-archive.server.ts"
import {
  INVERSE_TYPES,
  RELATIONSHIP_TYPES,
  type RelationshipType,
} from "../utils/public/relationship-types.ts"
import {
  migrateDatabase,
  openDatabase,
  type OpenDatabase,
} from "./database.server.ts"
import {
  createRelationships,
  findRelationship,
  findRelatives,
  type Relatives,
  removeRelationshipRows,
  rewriteRelationship,
} from "./relationships.server.ts"
import { relationships } from "./tables.ts"

/** Which group of the relatives a type is read into. */
const GROUPS: Record<RelationshipType, keyof Relatives> = {
  parent: "parents",
  child: "children",
  spouse: "partners",
  "ex-spouse": "partners",
  partner: "partners",
  "ex-partner": "partners",
  "step-parent": "stepParents",
  "step-child": "stepChildren",
  sibling: "siblings",
}

function person(key: string, gender?: FakePerson["gender"]): FakePerson {
  return {
    key,
    firstName: key,
    lastName: "Zkušební",
    gender,
    isAlive: false,
    parents: [],
  }
}

describe("the relatives of a person", () => {
  let connection: OpenDatabase

  beforeEach(async () => {
    connection = openDatabase(":memory:")
    await migrateDatabase(connection.database)
  })

  afterEach(() => connection.close())

  /** Persons by their keys, some of them with a year of birth: `Jan 1901`. */
  const write = (...people: (string | FakePerson)[]) => {
    const described = people.map((one) => {
      if (typeof one !== "string") return { person: one }
      const [key = "", year] = one.split(" ")
      return { person: person(key), year }
    })
    return writeArchive(connection.database, {
      ...EMPTY_ARCHIVE,
      events: described.flatMap(({ person: { key }, year }) =>
        year === undefined ? [] : [birth(key, year)]
      ),
      persons: described.map((one) => one.person),
    })
  }

  /** The first is the `type` of the last. */
  const relate = (
    ...relations: [
      relativeId: string,
      type: RelationshipType,
      personId: string,
    ][]
  ) =>
    connection.database.transaction((transaction) =>
      createRelationships(
        transaction,
        relations.map(([relativeId, type, personId]) => ({
          personId,
          relativeId,
          type,
          note: null,
        }))
      )
    )

  const find = async (id: string) =>
    (await findRelatives(connection.database, [id])).get(id)!

  const idsOf = (people: { id: string }[]) => people.map(({ id }) => id)

  it("are the same relationship from both sides", async () => {
    await write("Jan", "Eva")
    for (const type of RELATIONSHIP_TYPES) {
      await relate(["Jan", type, "Eva"])

      const [first] = (await find("Eva"))[GROUPS[type]]
      assert.deepEqual([first?.id, first?.type], ["Jan", type], type)
      const inverse = INVERSE_TYPES[type]
      const [second] = (await find("Jan"))[GROUPS[inverse]]
      assert.deepEqual([second?.id, second?.type], ["Eva", inverse], type)

      await connection.database.query(relationships).delete()
    }
  })

  it("come with their name, sex and life", async () => {
    await write("Jan 1901", person("Eva", "female"))
    await relate(["Eva", "parent", "Jan"])

    const [mother] = (await find("Jan")).parents
    assert.equal(mother?.first_name, "Eva")
    assert.equal(mother?.last_name, "Zkušební")
    assert.equal(mother?.gender, "female")
    const [son] = (await find("Eva")).children
    assert.equal(son?.life.birth?.date.start.year, 1901)
  })

  it("are read for several people at once, each with their own", async () => {
    await write("Jan", "Eva", "Petr")
    await relate(["Jan", "parent", "Petr"])

    const relatives = await findRelatives(connection.database, [
      "Jan",
      "Eva",
      "Petr",
    ])
    assert.deepEqual([...relatives.keys()], ["Jan", "Eva", "Petr"])
    assert.deepEqual(idsOf(relatives.get("Jan")!.children), ["Petr"])
    assert.deepEqual(idsOf(relatives.get("Petr")!.parents), ["Jan"])
    assert.deepEqual(relatives.get("Eva"), {
      parents: [],
      partners: [],
      children: [],
      siblings: [],
      stepParents: [],
      stepChildren: [],
      stepSiblings: [],
    })
    assert.equal((await findRelatives(connection.database, [])).size, 0)
  })

  it("have the first born first and who has no year last, by name", async () => {
    await write("Jan", "Zora", "Adam", "Petr 1930", "Eva 1925")
    await relate(
      ...["Zora", "Adam", "Petr", "Eva"].map(
        (child): [string, RelationshipType, string] => [child, "child", "Jan"]
      )
    )

    assert.deepEqual(idsOf((await find("Jan")).children), [
      "Eva",
      "Petr",
      "Adam",
      "Zora",
    ])
  })

  it("have the father before the mother, and an unstated sex last", async () => {
    await write(
      "Jan",
      person("Neznámý"),
      person("Eva", "female"),
      person("Petr", "male"),
      person("Adam", "male")
    )
    await relate(
      ["Neznámý", "parent", "Jan"],
      ["Eva", "parent", "Jan"],
      ["Petr", "parent", "Jan"],
      ["Adam", "parent", "Jan"]
    )

    assert.deepEqual(idsOf((await find("Jan")).parents), [
      "Adam",
      "Petr",
      "Eva",
      "Neznámý",
    ])
  })

  it("have the current partners before the former", async () => {
    await write("Jan", "Eva 1900", "Marie 1910", "Hana 1905")
    await relate(
      ["Eva", "ex-spouse", "Jan"],
      ["Marie", "spouse", "Jan"],
      ["Hana", "partner", "Jan"]
    )

    assert.deepEqual(idsOf((await find("Jan")).partners), [
      "Hana",
      "Marie",
      "Eva",
    ])
  })

  it("have for siblings whoever shares a parent, each once", async () => {
    await write("Otec", "Matka", "Jan", "Eva 1920", "Petr 1930", "Hana 1940")
    await relate(
      ...["Jan", "Eva", "Petr"].map(
        (child): [string, RelationshipType, string] => ["Otec", "parent", child]
      ),
      ...["Jan", "Eva"].map((child): [string, RelationshipType, string] => [
        "Matka",
        "parent",
        child,
      ]),
      ["Eva", "sibling", "Jan"],
      ["Hana", "sibling", "Jan"]
    )

    const { siblings } = await find("Jan")
    assert.deepEqual(
      siblings.map(({ id, relationshipId, sharedParentIds }) => [
        id,
        relationshipId !== null,
        sharedParentIds.toSorted(),
      ]),
      [
        ["Eva", true, ["Matka", "Otec"]],
        ["Petr", false, ["Otec"]],
        // Only somebody's word makes her one.
        ["Hana", true, []],
      ]
    )
  })

  /** Jan has both parents, and a step-mother with a daughter of her own. */
  const writeStepFamily = async () => {
    await write("Otec", "Matka", "Macecha", "Jan", "Eva 1920", "Petr 1930")
    await relate(
      ["Otec", "parent", "Jan"],
      ["Matka", "parent", "Jan"],
      ["Macecha", "step-parent", "Jan"],
      ["Macecha", "parent", "Eva"],
      ["Otec", "parent", "Petr"],
      ["Macecha", "parent", "Petr"]
    )
  }

  const tell = (siblings: Relatives["siblings"]) =>
    siblings.map(({ id, type, sharedParentIds, joiningParentIds }) => [
      id,
      type,
      sharedParentIds,
      joiningParentIds,
    ])

  it("tell a half-sibling and a stepsibling from a sibling, from both sides", async () => {
    await writeStepFamily()

    const ofJan = await find("Jan")
    assert.deepEqual(tell(ofJan.siblings), [
      ["Petr", "half-sibling", ["Otec"], []],
    ])
    assert.deepEqual(tell(ofJan.stepSiblings), [
      ["Eva", "step-sibling", [], ["Macecha"]],
    ])
    assert.equal(ofJan.stepSiblings[0]?.relationshipId, null)

    const ofEva = await find("Eva")
    assert.deepEqual(tell(ofEva.stepSiblings), [
      ["Jan", "step-sibling", [], ["Macecha"]],
    ])
    // Nobody wrote down who Eva's father is, and he may be Petr's.
    assert.deepEqual(tell(ofEva.siblings), [
      ["Petr", "sibling", ["Macecha"], []],
    ])
  })

  it("take whoever wrote down a sibling at their word, only once", async () => {
    await writeStepFamily()
    await relate(["Eva", "sibling", "Jan"], ["Petr", "sibling", "Jan"])

    const { siblings, stepSiblings } = await find("Jan")
    assert.deepEqual(tell(siblings), [
      ["Eva", "sibling", [], ["Macecha"]],
      ["Petr", "half-sibling", ["Otec"], []],
    ])
    assert.deepEqual(stepSiblings, [])
  })

  it("are read as if one relationship were not there", async () => {
    await writeStepFamily()
    const [stepMother] = (await find("Jan")).stepParents
    const { database } = connection
    const relationship = await findRelationship(
      database,
      stepMother!.relationshipId!
    )

    const without = (await findRelatives(database, ["Jan"], relationship!)).get(
      "Jan"
    )!
    assert.deepEqual(without.stepParents, [])
    assert.deepEqual(without.stepSiblings, [])
    assert.deepEqual(idsOf(without.siblings), ["Petr"])
  })

  it("are written all or none", async () => {
    await write("Jan", "Eva", "Petr")
    await relate(["Jan", "parent", "Petr"])

    for (const wrong of [
      ["Petr", "child", "Jan"],
      ["Eva", "sibling", "Eva"],
      ["Nikdo", "parent", "Jan"],
    ] as [string, RelationshipType, string][]) {
      await assert.rejects(async () => relate(["Eva", "parent", "Petr"], wrong))
    }
    assert.deepEqual(idsOf((await find("Petr")).parents), ["Jan"])
  })

  it("are written with their note on both sides, outside a transaction too", async () => {
    await write("Jan", "Eva")
    await createRelationships(connection.database, [
      { personId: "Jan", relativeId: "Eva", type: "spouse", note: "Z dopisu." },
    ])

    const rows = await connection.database.query(relationships).all()
    assert.deepEqual(
      rows.map(({ note }) => note),
      ["Z dopisu.", "Z dopisu."]
    )
  })

  it("come with the note and the id of the row that points at the person", async () => {
    await write("Jan", "Eva")
    await createRelationships(connection.database, [
      { personId: "Jan", relativeId: "Eva", type: "parent", note: "Z dopisu." },
    ])

    const [mother] = (await find("Jan")).parents
    const [son] = (await find("Eva")).children
    assert.equal(mother?.note, "Z dopisu.")
    const fromJan = await findRelationship(
      connection.database,
      mother!.relationshipId!
    )
    const fromEva = await findRelationship(
      connection.database,
      son!.relationshipId!
    )
    assert.deepEqual(
      [fromJan!.personId, fromJan!.relativeId, fromJan!.type],
      ["Jan", "Eva", "parent"]
    )
    assert.deepEqual(
      [fromEva!.personId, fromEva!.relativeId, fromEva!.type],
      ["Eva", "Jan", "child"]
    )
    assert.equal(fromJan!.inverseId, fromEva!.id)
    assert.equal(await findRelationship(connection.database, "nothing"), null)
  })

  it("keep the ids of a relationship written over by another", async () => {
    await write("Jan", "Eva")
    await relate(["Eva", "parent", "Jan"])
    const [mother] = (await find("Jan")).parents
    const stored = (await findRelationship(
      connection.database,
      mother!.relationshipId!
    ))!

    await connection.database.transaction(async (transaction) => {
      await removeRelationshipRows(transaction, stored)
      await rewriteRelationship(transaction, {
        ...stored,
        type: "child",
        note: "Opačně.",
      })
    })
    const rewritten = await findRelationship(connection.database, stored.id)
    assert.deepEqual(rewritten, {
      ...stored,
      type: "child",
      note: "Opačně.",
      updatedAt: rewritten!.updatedAt,
    })
    const [parent] = (await find("Eva")).parents
    assert.deepEqual(
      [parent?.id, parent?.relationshipId, parent?.note],
      ["Jan", stored.inverseId, "Opačně."]
    )
  })
})