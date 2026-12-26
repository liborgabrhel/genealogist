import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import {
  type PersonInFamily,
  type Relative,
  type Sibling,
} from "../../data/relationships.server.ts"
import { type Kinship } from "../../utils/public/relationship-types.ts"
import { layOutTree, type TreeLayout } from "./tree-layout.ts"
import { COUNT_WIDTH, NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"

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

const relative = (
  id: string,
  type: Kinship,
  gender?: PersonInFamily["gender"]
): Relative => ({
  ...person(id, gender),
  type,
  relationshipId: id,
  note: null,
})

const father = (id = "father") => relative(id, "parent")
const mother = (id = "mother") => relative(id, "parent", "female")
const partner = (id: string) => relative(id, "partner", "female")
const child = (id: string) => relative(id, "child")
const sibling = (id: string, ...sharedParentIds: string[]): Sibling => ({
  ...relative(id, "sibling"),
  type: "sibling",
  sharedParentIds,
  joiningParentIds: [],
})
const times = <T>(count: number, create: (index: number) => T): T[] =>
  Array.from({ length: count }, (_, index) => create(index))

const plant = (
  relatives: Partial<FamilyTree["relatives"]> = {},
  parentsOf: Record<string, Relative[]> = {}
): FamilyTree => ({
  anchor: person("anchor"),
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
  role: null,
})

/** Every place with its middle as the drawings measure it, from the middle of the anchor. */
function readPlaces(layout: TreeLayout) {
  const { anchor, partners, siblings } = layout.middle
  const read = (
    places: { left: number; person?: Relative; top: number }[] = []
  ) =>
    places.map(({ left, person, top }) => ({
      id: person?.id ?? "?",
      left,
      top,
      middle: left - anchor.left,
    }))
  return {
    anchor: { ...anchor, id: "anchor", middle: 0 },
    grandparents: read(
      layout.grandparents?.couples.flatMap(({ places }) => places)
    ),
    parents: read(layout.parents.places),
    siblings: read(siblings),
    partners: read(partners),
    children: read(layout.children?.places),
  }
}

const listMiddles = (places: { middle: number }[]) =>
  places.map(({ middle }) => middle)

const TREES: Record<string, FamilyTree> = {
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
}

describe("the layout of the tree", () => {
  it("stands as the design has drawn it", () => {
    const layout = layOutTree(TREES["the tree of 11a"]!)
    const places = readPlaces(layout)

    assert.deepEqual(listMiddles(places.grandparents), [-308, -108, 108, 308])
    assert.deepEqual(listMiddles(places.parents), [-100, 100])
    assert.deepEqual(listMiddles(places.siblings), [-600, -400, -200])
    assert.deepEqual(listMiddles(places.partners), [200])
    assert.deepEqual(listMiddles(places.children), [0, 200])
    assert.deepEqual(
      [
        places.grandparents[0]!.top,
        places.parents[0]!.top,
        places.anchor.top,
        places.children[0]!.top,
        layout.height,
      ],
      [26, 182, 338, 506, 596]
    )
  })

  it("shows the three oldest siblings and counts the rest", () => {
    const { anchor, others, siblings } = layOutTree(
      TREES["the tree of 11a"]!
    ).middle

    assert.deepEqual(
      siblings.map(({ person }) => person.id),
      ["sibling 0", "sibling 1", "sibling 2"]
    )
    assert.equal(others!.siblings.length, 4)
    assert.equal(others!.left, siblings[0]!.left - 24 - COUNT_WIDTH)
    assert.ok(others!.left < anchor.left)
  })

  it("leaves a place for a parent nobody knows", () => {
    const placesOf = (...parents: Relative[]) =>
      readPlaces(layOutTree(plant({ parents }))).parents.map(({ id }) => id)

    assert.deepEqual(placesOf(), ["?", "?"])
    assert.deepEqual(placesOf(father()), ["father", "?"])
    assert.deepEqual(placesOf(mother()), ["?", "mother"])
    assert.deepEqual(placesOf(relative("unstated", "parent", null)), [
      "unstated",
      "?",
    ])
    assert.deepEqual(placesOf(father("a"), father("b"), mother("c")), [
      "a",
      "b",
      "c",
    ])
  })

  it("leaves out the rows where nobody is", () => {
    const alone = layOutTree(TREES.nobody!)
    assert.equal(alone.grandparents, null)
    assert.equal(alone.children, null)
    assert.equal(alone.isAlone, true)
    assert.equal(alone.height, 322)

    const withChild = layOutTree(plant({ children: [child("son")] }))
    assert.equal(withChild.isAlone, false)
    assert.equal(withChild.height, 440)
  })

  it("puts children under the couple they are of", () => {
    const layout = layOutTree(
      plant(
        {
          partners: [partner("first"), partner("second")],
          children: [child("elder"), child("younger"), child("alone")],
        },
        {
          elder: [father("anchor"), partner("second")],
          younger: [father("anchor"), partner("first")],
          alone: [father("anchor")],
        }
      )
    )
    const { children, partners } = readPlaces(layout)

    assert.deepEqual(listMiddles(partners), [200, 416])
    assert.deepEqual(
      children.map(({ id }) => id),
      ["alone", "younger", "elder"]
    )
    // Each group wants to be at 0, 100 and 316, and takes 232.
    assert.deepEqual(listMiddles(children), [-93, 139, 371])
  })

  it("puts a child of two partners under the first", () => {
    const { children } = readPlaces(
      layOutTree(
        plant(
          {
            partners: [partner("first"), partner("second")],
            children: [child("both")],
          },
          { both: [partner("second"), partner("first")] }
        )
      )
    )

    assert.deepEqual(listMiddles(children), [100])
  })

  it("has a place for each occurrence of the same person", () => {
    const { grandparents } = readPlaces(
      layOutTree(
        plant(
          { parents: [father(), mother()] },
          { father: [father("same")], mother: [father("same")] }
        )
      )
    )

    assert.deepEqual(
      grandparents.map(({ id }) => id),
      ["same", "?", "same", "?"]
    )
  })

  it("joins siblings only to the parents they share", () => {
    const layout = layOutTree(TREES["half-siblings of either parent"]!)
    const { anchor } = layout.middle
    const toMiddle = (left: number) => left - anchor.left - NODE_WIDTH / 2
    const starts = layout.lines
      .filter(({ kind, points }) => {
        const bottom = layout.parents.top + 26 + NODE_HEIGHT
        return kind === "plain" && points[0]![1] === bottom
      })
      .map(({ points }) => toMiddle(points[0]![0]))

    assert.deepEqual(starts.toSorted(), [-100, 100])
  })

  it("draws no line to a sibling who shares no parent", () => {
    const { lines } = layOutTree(
      plant({
        parents: [father(), mother()],
        siblings: [sibling("written down")],
      })
    )

    assert.ok(lines.every(({ kind }) => kind !== "plain"))
  })
})

describe("whoever is in the tree", () => {
  for (const [name, tree] of Object.entries(TREES)) {
    const layout = layOutTree(tree)
    const boxes = Object.values(readPlaces(layout)).flat()
    const { others } = layout.middle

    it(`stands beside the others and inside, ${name}`, () => {
      for (const [index, first] of boxes.entries()) {
        assert.ok(first.left >= 24)
        assert.ok(first.left + NODE_WIDTH + 24 <= layout.width)
        assert.ok(first.top + NODE_HEIGHT <= layout.height)
        for (const second of boxes.slice(index + 1)) {
          assert.ok(
            first.top !== second.top ||
              Math.abs(first.left - second.left) >= NODE_WIDTH + 24,
            `${first.id} and ${second.id}`
          )
        }
      }
      assert.ok(others === null || others.left >= 24)
    })

    it(`has no line through them, ${name}`, () => {
      for (const [start, end] of listSegments(layout)) {
        for (const { id, left, top } of boxes) {
          // The lines to the partners start inside the anchor.
          const right = left + NODE_WIDTH - (id === "anchor" ? 6 : 0)
          const isApart =
            Math.max(start[0], end[0]) <= left ||
            Math.min(start[0], end[0]) >= right ||
            Math.max(start[1], end[1]) <= top ||
            Math.min(start[1], end[1]) >= top + NODE_HEIGHT
          assert.ok(isApart, `${id}: ${start} to ${end}`)
        }
      }
    })

    it(`has siblings under no line of somebody else, ${name}`, () => {
      const listVertical = (isPlain: boolean) =>
        listSegments({
          lines: layout.lines.filter(
            ({ kind }) => (kind === "plain") === isPlain
          ),
        }).filter(
          ([start, end]) => start[0] === end[0] && start[1] < layout.middle.top
        )
      for (const [start, end] of listVertical(true)) {
        for (const [otherStart, otherEnd] of listVertical(false)) {
          assert.ok(
            start[0] !== otherStart[0] ||
              Math.max(start[1], end[1]) <
                Math.min(otherStart[1], otherEnd[1]) ||
              Math.min(start[1], end[1]) >
                Math.max(otherStart[1], otherEnd[1]) ||
              // A sibling of all the same parents branches off the line of the anchor.
              start[1] === otherEnd[1],
            `${start} to ${end}`
          )
        }
      }
      const siblingLines = listVertical(true)
      for (const [index, [start, end]] of siblingLines.entries()) {
        for (const [otherStart, otherEnd] of siblingLines.slice(index + 1)) {
          assert.ok(
            start[0] !== otherStart[0] ||
              end[1] <= otherStart[1] ||
              otherEnd[1] <= start[1],
            `${start} to ${end} and ${otherStart} to ${otherEnd}`
          )
        }
      }
    })
  }
})

describe("the lines of different families", () => {
  const listHorizontal = (layout: TreeLayout) =>
    listSegments(layout).filter(
      ([start, end]) => start[1] === end[1] && start[0] !== end[0]
    )

  it("have a height of their own when they would run into each other", () => {
    const layout = layOutTree(TREES["ten children, three with nobody"]!)
    const heights = new Set(
      listHorizontal(layout)
        .map(([[, height]]) => height)
        .filter((height) => height > layout.middle.top + 116)
    )

    assert.equal(heights.size, 2)
  })

  it("keep one height when they are apart", () => {
    const layout = layOutTree(TREES["the tree of 11a"]!)
    const turns = listHorizontal(layout)
      .map(([[, height]]) => height)
      .filter((height) => height > 100 && height < 156)

    assert.deepEqual(new Set(turns), new Set([134]))
  })

  it("are parted where they cross", () => {
    assert.deepEqual(layOutTree(TREES["the tree of 11a"]!).crossings, [])

    const { crossings } = layOutTree(TREES["three parents and half-siblings"]!)
    assert.ok(crossings.some(({ kind }) => kind === "direct"))
    assert.ok(crossings.some(({ kind }) => kind === "plain"))
  })
})

function listSegments({ lines }: Pick<TreeLayout, "lines">) {
  return lines.flatMap(({ points }) =>
    points.slice(1).map((end, index) => [points[index]!, end] as const)
  )
}