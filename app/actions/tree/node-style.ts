import { css } from "remix/component"

import { NODE_HEIGHT, NODE_WIDTH } from "./tree-measures.ts"

/** The shape says the sex (11b). */
export const nodeShapes = {
  '&[data-shape="male"]': { "--node-radius": "var(--radius-node-man)" },
  '&[data-shape="female"]': { "--node-radius": "var(--radius-node-woman)" },
  '&[data-shape="unstated"]': {
    "--node-radius": "var(--radius-node-man) var(--radius-node-woman)",
  },
}

/** The box of a node, the same for a person and for a missing one (11b, 11f). The lines are under it. */
export const nodeStyle = css({
  ...nodeShapes,
  position: "absolute",
  zIndex: 2,
  width: `${NODE_WIDTH}px`,
  height: `${NODE_HEIGHT}px`,
  border: "1px solid var(--border-default)",
  borderRadius: "var(--node-radius)",
  backgroundColor: "var(--bg-surface-raised)",
  color: "var(--text-primary)",
  boxShadow: "var(--elev-1)",
  textDecoration: "none",
  "&[data-is-missing]": {
    borderStyle: "dashed",
    borderColor: "var(--text-faint)",
    backgroundColor: "transparent",
    color: "var(--text-secondary)",
    boxShadow: "none",
    // The border of a person under the pointer would be fainter in the dark than this one at rest.
    "&:hover": {
      borderColor: "var(--text-secondary)",
      backgroundColor: "var(--bg-surface-raised)",
      color: "var(--text-primary)",
      boxShadow: "var(--elev-2)",
    },
  },
  "&:hover": {
    borderColor: "var(--border-strong)",
    boxShadow: "var(--elev-2)",
  },
  // In a smaller tree the ring is as thick as anywhere else.
  "&:focus-visible": { outlineWidth: "max(3px, 3px / var(--tree-scale))" },
  "&[data-is-anchor]": {
    // The border stays 2 px in a smaller tree too, and a border would take the room of the words (11q).
    "--anchor-border": "var(--accent-solid)",
    "--anchor-inside":
      "inset 0 0 0 calc(max(2px, 2px / var(--tree-scale)) - 2px) var(--anchor-border)",
    "--anchor-halo":
      "0 0 0 max(4px, 4px / var(--tree-scale)) var(--focus-halo)",
    borderWidth: "2px",
    borderColor: "var(--anchor-border)",
    boxShadow: "var(--anchor-inside), var(--anchor-halo)",
    scrollInitialTarget: "nearest",
    scrollSnapAlign: "center",
    "&:hover": {
      "--anchor-border": "var(--accent-hover)",
      boxShadow: "var(--anchor-inside), var(--anchor-halo), var(--elev-2)",
    },
    "&:focus-visible": {
      outlineOffset: "max(3px, 3px / var(--tree-scale))",
      boxShadow:
        "var(--anchor-inside), 0 0 0 max(3px, 3px / var(--tree-scale)) var(--bg-surface-raised)",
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