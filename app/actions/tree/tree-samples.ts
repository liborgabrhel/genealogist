import { type FamilyTree } from "../../data/family-tree.server.ts"
import {
  type PersonInFamily,
  type Relative,
  type Sibling,
} from "../../data/relationships.server.ts"
import { type Kinship } from "../../utils/public/relationship-types.ts"
import { DEFAULT_TREE_VIEW, LARGEST_RANGE } from "./tree-view.ts"

/* Families for the tests of the tree. A new shape of a family gets its sample in `TREES`. */

const person = (
  id: string,
  gender: PersonInFamily["gender"] = "male"
): PersonInFamily => ({
  id,
  first_name: id,
  last_name: "Zkušební",
  gender,
  life: { birth: null, death: null, state: { kind: "living" } },
})

export const relative = (
  id: string,
  type: Kinship,
  gender?: PersonInFamily["gender"]
): Relative => ({
  ...person(id, gender),
  type,
  relationshipId: id,
  note: null,
})

export const father = (id = "father") => relative(id, "parent")
export const mother = (id = "mother") => relative(id, "parent", "female")
export const partner = (id: string) => relative(id, "partner", "female")
export const child = (id: string) => relative(id, "child")
export const sibling = (id: string, ...sharedParentIds: string[]): Sibling => ({
  ...relative(id, "sibling"),
  type: "sibling",
  sharedParentIds,
  joiningParentIds: [],
})
const times = <T>(count: number, create: (index: number) => T): T[] =>
  Array.from({ length: count }, (_, index) => create(index))

export const plant = (
  relatives: Partial<FamilyTree["relatives"]> = {},
  parentsOf: Record<string, Relative[]> = {},
  childrenOf: Record<string, Relative[]> = {},
  range: FamilyTree["range"] = DEFAULT_TREE_VIEW
): FamilyTree => ({
  anchor: person("anchor"),
  range,
  relatives: {
    parents: [],
    partners: [],
    children: [],
    siblings: [],
    stepParents: [],
    stepChildren: [],
    stepSiblings: [],
    ...relatives,
  },
  parentsOf: new Map(Object.entries(parentsOf)),
  childrenOf: new Map(Object.entries(childrenOf)),
  withChildren: new Set(),
  withParents: new Set(),
  role: null,
})

/** Two parents for everybody in so many generations over the one with the id. */
function plantAncestors(
  id: string,
  generations: number
): Record<string, Relative[]> {
  if (generations === 0) return {}
  const parents = [father(`${id}, father`), mother(`${id}, mother`)]
  return Object.assign(
    { [id]: parents },
    ...parents.map((parent) => plantAncestors(parent.id, generations - 1))
  )
}

export const TREES: Record<string, FamilyTree> = {
  "the tree of 11a": plant(
    {
      parents: [father(), mother()],
      partners: [partner("wife")],
      siblings: times(7, (index) =>
        sibling(`sibling ${index}`, "father", "mother")
      ),
      children: [child("son"), child("daughter")],
    },
    {
      father: [father("Antonín"), mother("Terezie")],
      mother: [father("Václav")],
      son: [father("anchor"), mother("wife")],
      daughter: [father("anchor"), mother("wife")],
    }
  ),
  nobody: plant(),
  "one parent and siblings through him": plant({
    parents: [father()],
    siblings: times(3, (index) => sibling(`sibling ${index}`, "father")),
  }),
  "three parents and half-siblings": plant({
    parents: [father("first"), father("second"), mother()],
    siblings: [
      sibling("of the second", "second"),
      sibling("of two", "first", "mother"),
      sibling("written down"),
    ],
  }),
  "a half-sibling right under a parent": plant({
    parents: [father("first"), father("second"), mother()],
    siblings: [sibling("of two", "first", "mother")],
  }),
  "half-siblings under parents who are not theirs": plant({
    parents: [father("first"), father("second"), mother()],
    siblings: [
      sibling("of the outer two", "first", "mother"),
      sibling("of the inner two", "second", "mother"),
    ],
  }),
  "five parents, each with four": plant(
    {
      parents: times(5, (index) => father(`parent ${index}`)),
      siblings: [
        sibling("of all", ...times(5, (index) => `parent ${index}`)),
        sibling("of the last", "parent 4"),
        sibling("of the first", "parent 0"),
      ],
    },
    Object.fromEntries(
      times(5, (index) => [
        `parent ${index}`,
        times(4, (place) => father(`${index} ${place}`)),
      ])
    )
  ),
  "half-siblings of either parent": plant({
    parents: [father(), mother()],
    siblings: [
      sibling("of the mother", "mother"),
      sibling("of both", "father", "mother"),
      sibling("of the father", "father"),
    ],
  }),
  "six partners, children with all and with nobody": plant(
    {
      partners: times(6, (index) => partner(`partner ${index}`)),
      children: [
        child("alone"),
        ...times(18, (index) => child(`child ${index}`)),
      ],
    },
    {
      alone: [father("anchor")],
      ...Object.fromEntries(
        times(18, (index) => [
          `child ${index}`,
          [father("anchor"), partner(`partner ${index % 6}`)],
        ])
      ),
    }
  ),
  "present and former partners, with children": plant(
    {
      partners: [
        relative("wife", "spouse", "female"),
        partner("partner"),
        relative("former wife", "ex-spouse", "female"),
        relative("former partner", "ex-partner", "female"),
      ],
      children: [child("son"), child("daughter")],
    },
    {
      son: [father("anchor"), mother("wife")],
      daughter: [father("anchor"), mother("former wife")],
    }
  ),
  "a former partner alone, with a child": plant(
    {
      partners: [relative("former wife", "ex-spouse", "female")],
      children: [child("son")],
    },
    { son: [father("anchor"), mother("former wife")] }
  ),
  "ten children, three with nobody": plant(
    {
      partners: [partner("wife")],
      children: times(10, (index) => child(`child ${index}`)),
    },
    Object.fromEntries(
      times(10, (index) => [
        `child ${index}`,
        index < 3 ? [father("anchor")] : [father("anchor"), mother("wife")],
      ])
    )
  ),
  "everybody in four generations up": plant(
    { parents: [father(), mother()] },
    { ...plantAncestors("father", 3), ...plantAncestors("mother", 3) },
    {},
    LARGEST_RANGE
  ),
  "four generations up through one side, with gaps": plant(
    { parents: [mother()], siblings: [sibling("sister", "mother")] },
    {
      mother: [father("a"), father("b"), mother("c")],
      a: [mother("over a")],
      b: [],
      c: [father("over c"), mother("beside him")],
      "over a": [father("first"), mother("second")],
      "over c": times(4, (index) => father(`one of four ${index}`)),
    },
    {},
    LARGEST_RANGE
  ),
  "three generations down, unlike in number": plant(
    {
      partners: [partner("wife")],
      children: times(4, (index) => child(`child ${index}`)),
    },
    Object.fromEntries(
      times(4, (index) => [
        `child ${index}`,
        index < 1 ? [father("anchor")] : [father("anchor"), mother("wife")],
      ])
    ),
    {
      "child 0": times(5, (index) => child(`grandchild 0 ${index}`)),
      "child 1": [],
      "child 2": [child("grandchild 2")],
      "child 3": times(3, (index) => child(`grandchild 3 ${index}`)),
      "grandchild 0 0": times(4, (index) => child(`great 0 ${index}`)),
      "grandchild 0 4": [child("great 4")],
      "grandchild 3 1": times(6, (index) => child(`great 3 ${index}`)),
    },
    LARGEST_RANGE
  ),
  "ten children with four each": plant(
    { children: times(10, (index) => child(`child ${index}`)) },
    {},
    Object.fromEntries(
      times(10, (index) => [
        `child ${index}`,
        times(4, (place) => child(`${index} ${place}`)),
      ])
    ),
    LARGEST_RANGE
  ),
  "somebody who is their own ancestor": plant(
    { parents: [father()], children: [child("grandfather")] },
    {
      father: [father("grandfather")],
      grandfather: [father("anchor")],
      anchor: [father()],
    },
    {
      grandfather: [child("father")],
      father: [child("anchor")],
    },
    LARGEST_RANGE
  ),
}