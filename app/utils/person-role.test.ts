import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  type Relative,
  type Relatives,
  type Sibling,
} from "../data/relationships.server.ts"
import { writePersonRole } from "./person-role.ts"
import {
  type RelationshipType,
  type SiblingKind,
} from "./public/relationship-types.ts"

const NOBODY: Relatives = {
  parents: [],
  partners: [],
  children: [],
  siblings: [],
  stepParents: [],
  stepChildren: [],
  stepSiblings: [],
}

/** Somebody as `Alois Malý`, or `Malý` when the first name is not known. */
function relative(name: string, type: RelationshipType): Relative {
  const [lastName = "", firstName] = name.split(" ").toReversed()
  return {
    id: name,
    first_name: firstName ?? null,
    last_name: lastName,
    gender: null,
    type,
    life: { birth: null, death: null, state: { kind: "living" } },
    relationshipId: `${type} ${name}`,
    note: null,
  }
}

const sibling = (name: string, type: SiblingKind = "sibling"): Sibling => ({
  ...relative(name, "sibling"),
  type,
  joiningParentIds: [],
  sharedParentIds: [],
})

describe("the role of a person without a first name", () => {
  it("has its words for a man, a woman and a sex nobody stated", () => {
    const write = (relatives: Partial<Relatives>) =>
      (["male", "female", null] as const).map((gender) =>
        writePersonRole(gender, { ...NOBODY, ...relatives })
      )
    const partner = (type: RelationshipType) =>
      write({ partners: [relative("Eva Malá", type)] })

    assert.deepEqual(write({ children: [relative("Eva Malá", "child")] }), [
      "otec osoby Eva Malá",
      "matka osoby Eva Malá",
      "rodič osoby Eva Malá",
    ])
    assert.deepEqual(write({ parents: [relative("Eva Malá", "parent")] }), [
      "syn osoby Eva Malá",
      "dcera osoby Eva Malá",
      "dítě osoby Eva Malá",
    ])
    assert.deepEqual(partner("spouse"), [
      "manžel osoby Eva Malá",
      "manželka osoby Eva Malá",
      "v manželství s osobou Eva Malá",
    ])
    assert.deepEqual(partner("ex-spouse"), [
      "bývalý manžel osoby Eva Malá",
      "bývalá manželka osoby Eva Malá",
      "dříve v manželství s osobou Eva Malá",
    ])
    assert.deepEqual(partner("partner"), [
      "partner osoby Eva Malá",
      "partnerka osoby Eva Malá",
      "v partnerském vztahu s osobou Eva Malá",
    ])
    assert.deepEqual(partner("ex-partner"), [
      "bývalý partner osoby Eva Malá",
      "bývalá partnerka osoby Eva Malá",
      "dříve v partnerském vztahu s osobou Eva Malá",
    ])
    assert.deepEqual(write({ siblings: [sibling("Eva Malá")] }), [
      "bratr osoby Eva Malá",
      "sestra osoby Eva Malá",
      "sourozenec osoby Eva Malá",
    ])
    assert.deepEqual(
      write({ siblings: [sibling("Eva Malá", "half-sibling")] }),
      [
        "polorodý bratr osoby Eva Malá",
        "polorodá sestra osoby Eva Malá",
        "polorodý sourozenec osoby Eva Malá",
      ]
    )
    assert.deepEqual(
      write({ stepSiblings: [sibling("Eva Malá", "step-sibling")] }),
      [
        "nevlastní bratr osoby Eva Malá",
        "nevlastní sestra osoby Eva Malá",
        "nevlastní sourozenec osoby Eva Malá",
      ]
    )
    assert.deepEqual(
      write({ stepChildren: [relative("Eva Malá", "step-child")] }),
      [
        "nevlastní otec osoby Eva Malá",
        "nevlastní matka osoby Eva Malá",
        "nevlastní rodič osoby Eva Malá",
      ]
    )
    assert.deepEqual(
      write({ stepParents: [relative("Eva Malá", "step-parent")] }),
      [
        "nevlastní syn osoby Eva Malá",
        "nevlastní dcera osoby Eva Malá",
        "nevlastní dítě osoby Eva Malá",
      ]
    )
  })

  it("is taken from the first relative in the order of the design", () => {
    const relatives: Relatives = {
      children: [
        relative("Alois Malý", "child"),
        relative("Eva Malá", "child"),
      ],
      partners: [
        relative("Anna Malá", "spouse"),
        relative("Hana Malá", "ex-spouse"),
      ],
      parents: [relative("Josef Malý", "parent")],
      // The half-sibling was born first.
      siblings: [sibling("Ivan Malý", "half-sibling"), sibling("Jan Malý")],
      stepChildren: [relative("Petr Horák", "step-child")],
      stepParents: [relative("Karel Horák", "step-parent")],
      stepSiblings: [sibling("Otto Horák", "step-sibling")],
    }
    const roles: (string | null)[] = []
    for (const group of [
      "children",
      "partners",
      "parents",
      "siblings",
      "stepChildren",
      "stepParents",
      "stepSiblings",
    ] as const) {
      roles.push(writePersonRole("male", relatives))
      relatives[group] = []
    }

    assert.deepEqual(roles, [
      "otec osoby Alois Malý",
      "manžel osoby Anna Malá",
      "syn osoby Josef Malý",
      "bratr osoby Jan Malý",
      "nevlastní otec osoby Petr Horák",
      "nevlastní syn osoby Karel Horák",
      "nevlastní bratr osoby Otto Horák",
    ])
    assert.equal(writePersonRole("male", relatives), null)
  })

  it("names a relative without a first name only when nobody has one", () => {
    const child = relative("Kučera", "child")
    const parent = relative("Kučerová", "parent")

    assert.equal(
      writePersonRole("male", {
        ...NOBODY,
        children: [child],
        parents: [parent, relative("Jan Kučera", "parent")],
      }),
      "syn osoby Jan Kučera"
    )
    assert.equal(
      writePersonRole("male", {
        ...NOBODY,
        children: [child],
        parents: [parent],
      }),
      "otec osoby Kučera"
    )
  })
})