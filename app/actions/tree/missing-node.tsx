import { css, type Handle } from "remix/component"

import { type PersonInFamily } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { toTreeOriginParams } from "../persons/dialog-origin.ts"
import { toRelationshipPresetParams } from "../persons/relationship-preset.ts"
import { type Neighbors } from "./find-neighbors.ts"
import { nodeFaceStyle, nodeStyle } from "./node-style.ts"
import { type TreeView } from "./tree-view.ts"

type Props = {
  anchorId: string
  /** Whose parent the archive does not have. */
  child: PersonInFamily
  /** The id of the node of the child, where the focus goes once nobody is missing over it (11w). */
  childNodeId: string
  /** Where the arrow keys lead from here (11t). */
  neighbors: Neighbors
  /** Which of the two it is, when neither parent is there. */
  order?: "first" | "second"
  /** The key of the place, which the neighbors of others name. */
  place: string
  style: { left: string; top: string }
  /** What the tree shows, for the way back from the form. */
  view: TreeView
}

const signStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  width: "30px",
  height: "30px",
  border: "1px dashed var(--text-faint)",
  borderRadius: "var(--radius-node-man) var(--radius-node-woman)",
  // The plus stays as thick in a smaller tree, where the words cannot be read.
  "& > svg": { strokeWidth: "max(1.75px, 1.75px / var(--tree-scale))" },
  ":hover > * > &": { borderColor: "var(--text-secondary)" },
})

const wordsStyle = css({ minWidth: 0, font: "var(--type-node-missing)" })

const ORDERS = {
  first: "první ze dvou odkazů",
  second: "druhý ze dvou odkazů",
}

/**
 * The place of a parent the archive does not have, which leads to where one is added (11v). It never says
 * which of the two: that the one who is there is a man does not say the other is a woman.
 */
export function MissingNode(handle: Handle<Props>) {
  return () => {
    const { anchorId, child, childNodeId, neighbors } = handle.props
    const { order, place, style, view } = handle.props
    const name = writePersonName(child.first_name, child.last_name)
    // The space that does not break keeps the last two words on one line.
    const text =
      order === undefined ? "Přidat dalšího\u00A0rodiče" : "Přidat rodiče"
    const spoken = [
      `${text.replace("\u00A0", " ")} k osobě ${name}`,
      ...(order === undefined ? [] : [ORDERS[order]]),
    ].join(", ")
    return (
      <a
        data-down={neighbors.down}
        data-is-missing=""
        data-left={neighbors.left}
        data-next-focus={childNodeId}
        data-opener={`${childNodeId} ${order ?? "other"}`}
        data-place={place}
        data-right={neighbors.right}
        data-rmx-reset-scroll="manual"
        data-shape="unstated"
        data-up={neighbors.up}
        href={routes.persons.addRelationship.href(
          { personId: child.id },
          {
            searchParams: {
              ...toTreeOriginParams(anchorId, child.id, view),
              ...toRelationshipPresetParams({ role: "parent" }),
            },
          }
        )}
        mix={nodeStyle}
        style={style}
      >
        <span aria-hidden="true" mix={nodeFaceStyle} title={spoken}>
          <span mix={signStyle}>
            <IconPlus />
          </span>
          <span mix={wordsStyle}>{text}</span>
        </span>
        <span mix={hiddenTextStyle}>{spoken}</span>
      </a>
    )
  }
}