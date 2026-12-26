import { css, type Handle, type RemixNode } from "remix/component"

import { type TreeRow as Row } from "./tree-layout.ts"

type Props = {
  /** The nodes. With a title they are the items of one list. */
  children: RemixNode
  row: Row
  title?: string
}

const rowStyle = css({
  position: "absolute",
  insetInline: 0,
  backgroundColor: "var(--g-band)",
  // It stays at the edge while the nodes scroll under it.
  "& > h2": {
    position: "sticky",
    left: 0,
    zIndex: 2,
    width: "max-content",
    padding: "var(--space-1) 14px",
    backgroundColor: "var(--g-band)",
    color: "var(--text-muted)",
    letterSpacing: "0.06em",
    // It has its size in every scale (11q).
    zoom: "calc(1 / var(--tree-scale))",
  },
  // In a smaller row it would lie over a node, so it is above the row.
  "[data-is-small] + [data-tree] & > h2": {
    paddingBlock: 0,
    backgroundColor: "var(--bg-canvas)",
    translate: "0 -100%",
  },
})

/** One generation of the tree. The row of the anchor has no title, because it has several lists (11e). */
export function TreeRow(handle: Handle<Props>) {
  const titleId = `tree-row-${handle.id}`

  return () => {
    const { children, row, title } = handle.props
    return (
      <div
        mix={rowStyle}
        style={{ top: `${row.top}px`, height: `${row.height}px` }}
      >
        {title === undefined ? (
          children
        ) : (
          <>
            <h2 id={titleId}>{title}</h2>
            <ul aria-labelledby={titleId} role="list">
              {children}
            </ul>
          </>
        )}
      </div>
    )
  }
}