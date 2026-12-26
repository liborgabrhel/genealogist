import { css, type Handle } from "remix/component"

import { type LineKind, type TreeLine } from "./tree-lines.ts"
import { type TreeLayout } from "./tree-layout.ts"

type Props = {
  layout: Pick<TreeLayout, "crossings" | "height" | "lines" | "width">
}

/** Those later in the order lie over the ones before. */
const ORDER: LineKind[] = ["plain", "missing", "direct"]

/* In a smaller tree the lines stay as thick, because the thickness says something (11q). */
const linesStyle = css({
  position: "absolute",
  top: 0,
  left: "50%",
  pointerEvents: "none",
  "& > path": {
    fill: "none",
    stroke: "var(--g-line)",
    strokeWidth: "max(1.5px, 1.5px / var(--tree-scale))",
  },
  '& > path[data-kind="direct"]': {
    stroke: "var(--g-lineage)",
    strokeWidth: "max(2.5px, 2.5px / var(--tree-scale))",
  },
  '& > path[data-kind="missing"]': { strokeDasharray: "5 4" },
  "& > path[data-is-gap]": { stroke: "var(--bg-canvas)", strokeWidth: "6px" },
})

/** The lines between the nodes, for the eye alone: a node says in words who it is to whom (11e). */
export function DrawnLines(handle: Handle<Props>) {
  return () => {
    const { crossings, height, lines, width } = handle.props.layout
    return (
      <svg
        aria-hidden="true"
        height={height}
        mix={linesStyle}
        style={{ marginLeft: `${-width / 2}px` }}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
      >
        {ORDER.flatMap((kind) =>
          lines
            .filter((line) => line.kind === kind)
            .map(({ points }) => <path d={toPath(points)} data-kind={kind} />)
        )}
        {crossings.flatMap(({ kind, left, top }) => [
          <path d={`M${left - 5} ${top}H${left + 5}`} data-is-gap="" />,
          <path d={`M${left} ${top - 4}V${top + 4}`} data-kind={kind} />,
        ])}
      </svg>
    )
  }
}

const toPath = (points: TreeLine["points"]) =>
  `M${points.map(([left, top]) => `${left} ${top}`).join("L")}`