import { css } from "remix/component"

import { NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"

/**
 * The box of a node, the same for a person and for a missing one (11b, 11f). The shape says the sex,
 * and the lines are under it.
 */
export const nodeStyle = css({
  position: "absolute",
  zIndex: 1,
  width: `${NODE_WIDTH}px`,
  height: `${NODE_HEIGHT}px`,
  border: "1px solid var(--border-default)",
  borderRadius: "var(--node-radius)",
  backgroundColor: "var(--bg-surface-raised)",
  color: "var(--text-primary)",
  boxShadow: "var(--elev-1)",
  textDecoration: "none",
  '&[data-shape="male"]': { "--node-radius": "var(--radius-node-man)" },
  '&[data-shape="female"]': { "--node-radius": "var(--radius-node-woman)" },
  '&[data-shape="unstated"]': {
    "--node-radius": "var(--radius-node-man) var(--radius-node-woman)",
  },
  "&[data-is-missing]": {
    borderStyle: "dashed",
    borderColor: "var(--text-faint)",
    backgroundColor: "transparent",
    color: "var(--text-secondary)",
    boxShadow: "none",
  },
  "a&:hover": {
    borderColor: "var(--border-strong)",
    boxShadow: "var(--elev-2)",
  },
  "&[data-is-anchor]": {
    borderWidth: "2px",
    borderColor: "var(--accent-solid)",
    boxShadow: "0 0 0 4px var(--focus-halo)",
    scrollInitialTarget: "nearest",
    scrollSnapAlign: "none center",
    "&:hover": {
      borderColor: "var(--accent-hover)",
      boxShadow: "0 0 0 4px var(--focus-halo), var(--elev-2)",
    },
    "&:focus-visible": {
      outlineOffset: "3px",
      boxShadow: "0 0 0 3px var(--bg-surface-raised)",
    },
  },
})

/** What is inside: the avatar, the words and the sign. */
export const nodeFaceStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-2)",
  height: "100%",
  paddingInline: "9px",
  "[data-is-anchor] > &": { paddingInline: "8px" },
})