import { css, type Handle } from "remix/component"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import {
  nameRelationship,
  writeRelationship,
} from "../../utils/public/relationship-words.ts"
import { countSiblings } from "../persons/sibling-counts.ts"
import { DrawnLines } from "./drawn-lines.tsx"
import { MissingNode } from "./missing-node.tsx"
import { PersonNode } from "./person-node.tsx"
import { AnchorInMiddle } from "./public/anchor-in-middle.tsx"
import {
  layOutTree,
  type ParentPlaces,
  type PersonPlace,
} from "./tree-layout.ts"
import { COUNT_WIDTH, NODE_HEIGHT } from "./tree-measures.ts"
import { TreeRow } from "./tree-row.tsx"

type Props = {
  /** The anchor gets the focus when the page opens. */
  isAnchorFocused: boolean
  tree: FamilyTree
}

/* Alone it scrolls, never the page: the header and the legend stay (11e). */
const canvasStyle = css({
  overflowX: "auto",
  backgroundColor: "var(--bg-canvas)",
  "& > div": { position: "relative", isolation: "isolate", minWidth: "100%" },
  "& ul": { margin: 0, padding: 0, listStyle: "none" },
})

const countStyle = css({
  position: "absolute",
  zIndex: 1,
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
    const { isAnchorFocused, tree } = handle.props
    const layout = layOutTree(tree)
    const { children, grandparents, height, isAlone, middle, parents, width } =
      layout
    const anchorId = tree.anchor.id

    /** From the middle of the canvas, which is wider than the tree in a wide window. */
    const placeAt = (
      { left, top }: { left: number; top: number },
      rowTop: number
    ) => ({
      left: `calc(50% + ${left - width / 2}px)`,
      top: `${top - rowTop}px`,
    })
    const renderPerson = (
      place: PersonPlace,
      rowTop: number,
      {
        hasKinship = false,
        relation,
      }: { hasKinship?: boolean; relation?: string } = {}
    ) => {
      const { person } = place
      const kinship = nameRelationship(person.type, person.gender)
      return (
        <li key={person.id}>
          <PersonNode
            anchorId={anchorId}
            kinship={hasKinship ? kinship : undefined}
            person={person}
            relation={relation ?? kinship}
            style={placeAt(place, rowTop)}
          />
        </li>
      )
    }
    const renderParents = (
      { child, places }: ParentPlaces,
      rowTop: number,
      isOfAnchor: boolean
    ) => {
      const hasOther = places.some(({ kind }) => kind === "person")
      return places.map((place, index) =>
        place.kind === "person" ? (
          renderPerson(place, rowTop, {
            relation: isOfAnchor
              ? undefined
              : writeRelationship(
                  place.person.type,
                  place.person.gender,
                  writePersonName(child.first_name, child.last_name)
                ),
          })
        ) : (
          // Two empty places are one thing to hear.
          <li aria-hidden={!hasOther && index > 0 ? "true" : undefined}>
            <MissingNode
              child={child}
              hasOther={hasOther}
              style={placeAt(place, rowTop)}
            />
          </li>
        )
      )
    }

    return (
      // A new element for each anchor, because one that stays keeps how far it was scrolled.
      <div data-rmx-key={anchorId} data-tree="" mix={canvasStyle}>
        <div style={{ width: `${width}px`, height: `${height}px` }}>
          {grandparents !== null && (
            <TreeRow row={grandparents} title="Prarodiče">
              {grandparents.couples.flatMap((couple) =>
                renderParents(couple, grandparents.top, false)
              )}
            </TreeRow>
          )}
          <TreeRow row={parents} title="Rodiče">
            {renderParents(parents, parents.top, true)}
          </TreeRow>
          <TreeRow row={middle}>
            {middle.siblings.length > 0 && (
              <ul aria-label="Sourozenci" role="list">
                {middle.siblings.map((place) =>
                  renderPerson(place, middle.top, { hasKinship: true })
                )}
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
              </ul>
            )}
            <PersonNode
              anchorId={anchorId}
              isAnchor
              isFocused={isAnchorFocused}
              person={tree.anchor}
              style={placeAt(middle.anchor, middle.top)}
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
          {children !== null && (
            <TreeRow row={children} title="Děti">
              {children.places.map((place) =>
                renderPerson(place, children.top)
              )}
            </TreeRow>
          )}
          <DrawnLines layout={layout} />
        </div>
        <AnchorInMiddle />
      </div>
    )
  }
}