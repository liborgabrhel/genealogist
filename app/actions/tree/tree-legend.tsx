import { css } from "remix/component"

import { IconArrowUp } from "../../ui/icon-arrow-up/component.tsx"

/* As high as `LEGEND_HEIGHT` where it stands in one line. */
const legendStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "6px 18px",
  margin: 0,
  padding: "11px var(--space-6)",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-surface)",
  color: "var(--text-secondary)",
  font: "var(--type-detail)",
  listStyle: "none",
  "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
  "& > li": {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--space-2)",
  },
})

/* The corners of a node are cut to the size of the sample. */
const sampleStyle = css({
  flex: "none",
  width: "26px",
  height: "16px",
  border: "1px solid var(--text-faint)",
  backgroundColor: "var(--bg-surface-raised)",
  '&[data-sample="male"]': { borderRadius: "3px" },
  '&[data-sample="female"]': { borderRadius: "8px" },
  '&[data-sample="unstated"]': { borderRadius: "2px 8px" },
  '&[data-sample="direct"]': {
    height: 0,
    border: 0,
    borderTop: "2.5px solid var(--g-lineage)",
  },
})

const arrowStyle = css({ color: "var(--text-muted)" })

const SAMPLES = [
  { key: "male", text: "muž" },
  { key: "female", text: "žena" },
  { key: "unstated", text: "pohlaví neuvedeno" },
  { key: "continuation", text: "pokračuje v archivu" },
  { key: "direct", text: "předci a potomci" },
]

/** What the shapes, the arrow and the thick line of the tree mean (11e, 11x). */
export function TreeLegend() {
  return () => (
    <ul mix={legendStyle} role="list">
      {SAMPLES.map(({ key, text }) => (
        <li key={key}>
          {key === "continuation" ? (
            <IconArrowUp mix={arrowStyle} size={14} />
          ) : (
            <span data-sample={key} mix={sampleStyle} />
          )}
          {text}
        </li>
      ))}
    </ul>
  )
}