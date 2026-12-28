import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Relative } from "../../data/relationships.server.ts"
import { layOutTree, type TreeLayout } from "./tree-layout.ts"
import { COUNT_WIDTH, NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"
import {
  child,
  father,
  mother,
  partner,
  plant,
  relative,
  sibling,
  TREES,
} from "./tree-samples.ts"
import { DEFAULT_TREE_VIEW, LARGEST_RANGE } from "./tree-view.ts"

/** Every place with its middle as the drawings measure it, from the middle of the anchor. */
function readPlaces(layout: TreeLayout) {
  const { anchor, partners, siblings } = layout.middle
  const read = (places: { left: number; person?: Relative; top: number }[]) =>
    places.map(({ left, person, top }) => ({
      id: person?.id ?? "?",
      left,
      top,
      middle: left - anchor.left,
    }))
  const [parents = [], grandparents = [], ...fartherUp] = layout.ancestors.map(
    ({ couples }) => read(couples.flatMap(({ places }) => places))
  )
  const [children = [], ...fartherDown] = layout.descendants.map(({ places }) =>
    read(places)
  )
  return {
    anchor: { ...anchor, id: "anchor", middle: 0 },
    farther: [...fartherUp, ...fartherDown].flat(),
    grandparents,
    parents,
    siblings: read(siblings),
    partners: read(partners),
    children,
  }
}

const listMiddles = (places: { middle: number }[]) =>
  places.map(({ middle }) => middle)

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
    assert.equal(alone.ancestors.length, 1)
    assert.equal(alone.descendants.length, 0)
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

  it("tells the line to a former partner from the one to a present one", () => {
    const { lines, middle } = layOutTree(
      TREES["present and former partners, with children"]!
    )
    const kindOf = ({ left, top }: { left: number; top: number }) =>
      lines.find(({ points }) => {
        const [endLeft, endTop] = points.at(-1)!
        return endLeft === left && endTop === top + NODE_HEIGHT / 2
      })!.kind

    assert.deepEqual(
      middle.partners.map((place) => [place.person.type, kindOf(place)]),
      [
        ["spouse", "plain"],
        ["partner", "plain"],
        ["ex-spouse", "former"],
        ["ex-partner", "former"],
      ]
    )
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
        const bottom = layout.ancestors[0]!.top + 26 + NODE_HEIGHT
        return kind === "plain" && points[0]![1] === bottom
      })
      .map(({ points }) => toMiddle(points[0]![0]))

    assert.deepEqual(starts.toSorted(), [-100, 100])
  })

  it("has as many generations as the range", () => {
    const { childrenOf, parentsOf } =
      TREES["somebody who is their own ancestor"]!
    for (const [ancestors, descendants] of [
      [1, 1],
      [3, 2],
      [4, 3],
    ] as const) {
      const layout = layOutTree(
        plant(
          { parents: [father()], children: [child("grandfather")] },
          Object.fromEntries(parentsOf),
          Object.fromEntries(childrenOf),
          { ancestors, descendants }
        )
      )
      assert.equal(layout.ancestors.length, ancestors)
      assert.equal(layout.descendants.length, descendants)
    }
  })

  it("moves nobody to the side for a further generation", () => {
    for (const tree of Object.values(TREES)) {
      const small = layOutTree({ ...tree, range: DEFAULT_TREE_VIEW })
      const large = layOutTree({ ...tree, range: LARGEST_RANGE })
      const read = (layout: TreeLayout) => {
        return Object.values({ ...readPlaces(layout), farther: [] })
          .flat()
          .map(({ id, middle, top }) => ({
            id,
            middle: middle.toFixed(2),
            top: (top - layout.middle.top).toFixed(2),
          }))
      }
      assert.deepEqual(read(large), read(small))
    }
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

  it("run between the generations and not over them", () => {
    for (const [name, tree] of Object.entries(TREES)) {
      const layout = layOutTree(tree)
      for (const row of [...layout.ancestors, ...layout.descendants]) {
        const inside = listHorizontal(layout)
          .map(([[, height]]) => height - row.top)
          .filter((height) => height > 0 && height < row.height)
        // The two parents of somebody are joined through the middle of their nodes.
        assert.ok(
          inside.every((height) => height === 26 + NODE_HEIGHT / 2),
          `${name}: ${inside}`
        )
      }
    }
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