import { css, type Handle } from "remix/component"

import { type Way } from "./find-ways.ts"
import { nodeShapes } from "./node-style.ts"
import { toPath } from "./tree-lines.ts"
import { NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"

type Props = {
  /** Where the tree begins, because the way leads out of the row it stands in. */
  style: { left: string; top: string }
  way: Way
}

const shown = { opacity: 1, transitionDelay: "var(--rest)" }

/* It is over the other lines and under the nodes, and its frames are over the nodes. */
const wayStyle = css({
  position: "absolute",
  pointerEvents: "none",
  "& > *": {
    position: "absolute",
    opacity: 0,
    transition: "opacity var(--motion-short) var(--ease-change)",
    "@media (prefers-reduced-motion: reduce)": { transitionDuration: "0s" },
  },
  "& > svg": {
    top: 0,
    left: 0,
    zIndex: 1,
    overflow: "visible",
    fill: "none",
    stroke: "var(--accent-solid)",
    strokeWidth: "max(4px, 4px / var(--tree-scale))",
  },
  "& > span": {
    ...nodeShapes,
    zIndex: 3,
    width: `${NODE_WIDTH}px`,
    height: `${NODE_HEIGHT}px`,
    border: "max(2px, 2px / var(--tree-scale)) solid var(--accent-solid)",
    borderRadius: "var(--node-radius)",
  },
  // A finger opens the tree of the person at once.
  "@media (hover: hover)": { "a:hover + & > *": shown },
  // The pointer goes first.
  "[data-tree]:not(:has(a:hover)) a:focus-visible + & > *": shown,
})

/**
 * Through whom the person before it is related to the one in the middle, seen once the pointer or the focus
 * of the keyboard rests on them (11u). A screen reader hears it from the node.
 */
export function NodeWay(handle: Handle<Props>) {
  return () => {
    const { style, way } = handle.props
    return (
      <span aria-hidden="true" data-way="" mix={wayStyle} style={style}>
        <svg height="1" width="1">
          <path d={way.lines.map(toPath).join("")} />
        </svg>
        {way.people.map(({ left, person, top }) => (
          <span
            data-shape={person.gender ?? "unstated"}
            style={{ left: `${left}px`, top: `${top}px` }}
          />
        ))}
      </span>
    )
  }
}