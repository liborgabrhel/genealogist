import { css, type Handle } from "remix/component"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { type PersonInFamily } from "../../data/relationships.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import {
  nameRelationship,
  writeRelationship,
} from "../../utils/public/relationship-words.ts"
import { countSiblings } from "../persons/sibling-counts.ts"
import { DrawnLines } from "./drawn-lines.tsx"
import { findContinuations } from "./find-continuations.ts"
import { findShownMarks, type Marks } from "./find-marks.ts"
import { findNeighbors } from "./find-neighbors.ts"
import { findWays } from "./find-ways.ts"
import { GenerationChoice } from "./generation-choice.tsx"
import { ANCESTOR_NAMES, DESCENDANT_NAMES } from "./generation-names.ts"
import { MissingNode } from "./missing-node.tsx"
import { findNodeIds } from "./node-ids.ts"
import { NodeWay } from "./node-way.tsx"
import { PersonNode } from "./person-node.tsx"
import { TreeControls } from "./public/tree-controls.tsx"
import { TreeRail } from "./public/tree-rail.tsx"
import {
  isPerson,
  type ParentPlaces,
  type PersonPlace,
  type Place,
  placeKey,
  type TreeLayout,
} from "./tree-layout.ts"
import { COUNT_WIDTH, HALF_NODE, NODE_HEIGHT } from "./tree-measures.ts"
import { TreeRow } from "./tree-row.tsx"
import { type TreeView } from "./tree-view.ts"

type Props = {
  /** How many persons are in the tree, _18 z 248 osob_. */
  count: string
  /** The anchor gets the focus when the page opens. */
  isAnchorFocused: boolean
  layout: TreeLayout
  marks: Marks
  /** 1 for 100 %. */
  scale: number
  tree: FamilyTree
  view: TreeView
}

/*
 * Alone it scrolls, never the page: the header and the legend stay (11e). It is as high as the tree at
 * 100 %, whatever the scale, but not higher than the window (log 0026), and the tree in it is `zoom`ed, so
 * that it stays text and the canvas knows how far it goes (11q, log 0024). Only the script scrolls it down,
 * so a wheel gets to the page. A finger scrolls a higher tree, and at its edge the page (11z).
 */
const canvasStyle = css({
  display: "grid",
  gridTemplateColumns: "100%",
  alignItems: "safe center",
  overflowX: "auto",
  overflowY: "hidden",
  "@media (pointer: coarse)": { overflowY: "auto" },
  // What gets the focus is seen whole.
  scrollPadding: "24px",
  backgroundColor: "var(--bg-canvas)",
  // The script takes two fingers when it is there and the page is not zoomed.
  touchAction: "manipulation",
  "& > div": {
    position: "relative",
    isolation: "isolate",
    minWidth: "100%",
    zoom: "var(--tree-scale)",
  },
  "& ul": { margin: 0, padding: 0, listStyle: "none" },
  "[data-can-move] + &": {
    cursor: "grab",
    WebkitUserSelect: "none",
    userSelect: "none",
  },
  "[data-is-held] + &": {
    cursor: "grabbing",
    "& > div": { pointerEvents: "none" },
  },
  // Nothing would lead back from another scale.
  "@media (scripting: none)": { "--tree-scale": "1 !important" },
})

const countStyle = css({
  position: "absolute",
  zIndex: 2,
  display: "flex",
  alignItems: "center",
  width: `${COUNT_WIDTH}px`,
  height: `${NODE_HEIGHT}px`,
  color: "var(--text-secondary)",
  font: "var(--type-label)",
  textAlign: "center",
  "& > span": { flex: 1 },
})

const nobodyStyle = css({
  position: "absolute",
  top: "calc(100% + 6px)",
  insetInline: 0,
  margin: 0,
  color: "var(--text-secondary)",
  textAlign: "center",
})

/** Everybody around the anchor, in rows by generation, with the lines between them (11e). */
export function TreeCanvas(handle: Handle<Props>) {
  return () => {
    const { count, isAnchorFocused, layout, marks } = handle.props
    const { scale, tree, view } = handle.props
    const { ancestors, descendants, height, isAlone, middle, width } = layout
    const anchorId = tree.anchor.id
    const neighbors = findNeighbors(layout)
    const nodeIds = findNodeIds(layout)
    const ways = findWays(layout)
    const continuations = findContinuations(layout, tree)
    const continuationOf = new Map(
      continuations.map(({ place, type }) => [placeKey(place), type])
    )

    const anchorLeft = middle.anchor.left + HALF_NODE
    const placeAt = ({ left, top }: Place, rowTop: number) => ({
      left: `calc(var(--tree-left) + ${left}px)`,
      top: `${top - rowTop}px`,
    })
    /** @param next Whose parent or child the person is, the anchor unless said otherwise. */
    const renderPerson = (
      place: PersonPlace,
      rowTop: number,
      {
        hasKinship = false,
        next,
      }: { hasKinship?: boolean; next?: PersonInFamily } = {}
    ) => {
      const { person } = place
      const kinship = nameRelationship(person.type, person.gender)
      const key = placeKey(place)
      const nodeId = nodeIds.get(key)
      const way = ways.get(key)
      const isFar = next !== undefined && next.id !== anchorId
      return (
        <li key={nodeId ?? person.id}>
          <PersonNode
            anchorId={anchorId}
            continuation={continuationOf.get(key)}
            isFar={isFar}
            kinship={hasKinship ? kinship : undefined}
            marks={findShownMarks(person.id, marks, view)}
            neighbors={neighbors.get(key) ?? {}}
            nodeId={nodeId}
            person={person}
            place={key}
            relation={
              isFar
                ? writeRelationship(
                    person.type,
                    person.gender,
                    writePersonName(next.first_name, next.last_name)
                  )
                : kinship
            }
            style={placeAt(place, rowTop)}
            view={view}
          />
          {way !== undefined && (
            <NodeWay style={placeAt({ left: 0, top: 0 }, rowTop)} way={way} />
          )}
        </li>
      )
    }
    const renderParents = ({ child, places }: ParentPlaces, rowTop: number) => {
      const childNodeId = nodeIds.get(placeKey(child))!
      const hasOther = places.some(isPerson)
      return places.map((place, index) =>
        isPerson(place) ? (
          renderPerson(place, rowTop, { next: child.person })
        ) : (
          <li key={`${childNodeId} ${index}`} data-is-empty="">
            <MissingNode
              anchorId={anchorId}
              child={child.person}
              childNodeId={childNodeId}
              neighbors={neighbors.get(placeKey(place)) ?? {}}
              order={hasOther ? undefined : index === 0 ? "first" : "second"}
              place={placeKey(place)}
              style={placeAt(place, rowTop)}
              view={view}
            />
          </li>
        )
      )
    }

    return (
      // A new element for each anchor, because one that stays keeps how far it was scrolled.
      <div data-rmx-key={anchorId}>
        <GenerationChoice treePersonId={anchorId} view={view} />
        <TreeControls
          anchor={{
            left: anchorLeft,
            top: middle.anchor.top + NODE_HEIGHT / 2,
          }}
          count={count}
          name={writePersonName(tree.anchor.first_name, tree.anchor.last_name)}
          range={tree.range}
          scale={scale}
          size={{ height, width }}
        />
        <div
          data-tree=""
          mix={canvasStyle}
          style={{
            "--tree-scale": scale,
            gridTemplateRows: `min(${height}px, var(--highest-canvas))`,
          }}
        >
          <div
            style={{
              // In a canvas wider than the tree the anchor is as near its middle as the edges of the tree let
              // it, so that another generation moves nobody to the side (11p, 11z). `measureMargin()` counts
              // the same.
              "--tree-left": `clamp(0px, 50% - ${anchorLeft}px, 100% - ${width}px)`,
              width: `${width}px`,
              height: `${height}px`,
            }}
          >
            {/* The oldest are read first. */}
            {ancestors
              .map((row, index) => (
                <TreeRow
                  key={ANCESTOR_NAMES[index]}
                  row={row}
                  title={ANCESTOR_NAMES[index]}
                >
                  {row.couples.flatMap((couple) =>
                    renderParents(couple, row.top)
                  )}
                </TreeRow>
              ))
              .toReversed()}
            <TreeRow row={middle}>
              {middle.siblings.length > 0 && (
                <ul aria-label="Sourozenci" role="list">
                  {middle.others !== null && (
                    <li
                      mix={countStyle}
                      style={placeAt(middle.others, middle.top)}
                    >
                      <span aria-hidden="true">
                        +{countSiblings(middle.others.siblings)}
                      </span>
                      <span mix={hiddenTextStyle}>
                        Kromě tří zobrazených ještě{" "}
                        {countSiblings(middle.others.siblings)}
                      </span>
                    </li>
                  )}
                  {middle.siblings.map((place) =>
                    renderPerson(place, middle.top, { hasKinship: true })
                  )}
                </ul>
              )}
              <PersonNode
                anchorId={anchorId}
                isAnchor
                isFocused={isAnchorFocused}
                marks={findShownMarks(anchorId, marks, view)}
                neighbors={neighbors.get(placeKey(middle.anchor)) ?? {}}
                nodeId={nodeIds.get(placeKey(middle.anchor))}
                person={tree.anchor}
                place={placeKey(middle.anchor)}
                style={placeAt(middle.anchor, middle.top)}
                view={view}
              />
              {middle.partners.length > 0 && (
                <ul aria-label="Partneři" role="list">
                  {middle.partners.map((place) =>
                    renderPerson(place, middle.top, { hasKinship: true })
                  )}
                </ul>
              )}
              {isAlone && (
                <p mix={nobodyStyle}>V tomhle rodokmenu není nikdo další.</p>
              )}
            </TreeRow>
            {descendants.map((row, index) => (
              <TreeRow
                key={DESCENDANT_NAMES[index]}
                row={row}
                title={DESCENDANT_NAMES[index]}
              >
                {row.places.map((place) =>
                  renderPerson(place, row.top, { next: place.parent.person })
                )}
              </TreeRow>
            ))}
            <DrawnLines
              areThick={view.areLinesThick}
              continuations={continuations}
              layout={layout}
            />
          </div>
        </div>
        <TreeRail />
      </div>
    )
  }
}