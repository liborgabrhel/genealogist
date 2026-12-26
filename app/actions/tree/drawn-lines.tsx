import { css, type Handle } from "remix/component"

import { type LineKind, toPath } from "./tree-lines.ts"
import { type TreeLayout } from "./tree-layout.ts"

type Props = {
  layout: Pick<TreeLayout, "crossings" | "height" | "lines" | "width">
}

/** Those later in the order lie over the ones before. */
const ORDER: LineKind[] = ["plain", "missing", "direct"]

/* The green lines beside a way that is seen, so that only the way is thick (11u). */
const besideWay = {
  '& > [data-kind="direct"]': {
    stroke: "var(--g-line)",
    transitionDelay: "var(--rest)",
  },
  '& > path[data-kind="direct"]': {
    strokeWidth: "max(1.5px, 1.5px / var(--tree-scale))",
  },
  '& > g[data-kind="direct"] > path:last-child': {
    scale: "max(0.6, 0.6 / var(--tree-scale)) 1",
    transitionDelay: "var(--rest)",
  },
}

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
  // Where a line goes under another, it is as much wider and higher as the lines are.
  "& > g": {
    stroke: "var(--g-line)",
    strokeWidth: "max(6px, 3.5px / var(--tree-scale))",
    '&[data-kind="direct"]': { stroke: "var(--g-lineage)" },
    "& > path": { scale: "max(1, 1 / var(--tree-scale)) 1" },
    "& > path:first-child": {
      // Wider than that it would reach the next line.
      scale: "clamp(1, 1 / var(--tree-scale), 3) 1",
      stroke: "var(--bg-canvas)",
    },
  },
  '& > [data-kind="direct"], & > g > path:last-child': {
    transitionProperty: "stroke, stroke-width, scale",
    transitionDuration: "var(--motion-short)",
    transitionTimingFunction: "var(--ease-change)",
    "@media (prefers-reduced-motion: reduce)": { transitionDuration: "0s" },
  },
  "@media (hover: hover)": {
    "[data-tree]:has(a:hover + [data-way]) &": besideWay,
  },
  "[data-tree]:not(:has(a:hover)):has(a:focus-visible + [data-way]) &":
    besideWay,
})

/** Half of each line at 100 %, for the piece of it that goes over the gap. */
const HALF_THICKNESS: Record<LineKind, number> = {
  direct: 1.25,
  missing: 0.75,
  plain: 0.75,
}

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
        {crossings.map(({ kind, left, top }) => (
          <g data-kind={kind} style={{ translate: `${left}px ${top}px` }}>
            <path d="M-5 0H5" />
            <path d={`M${-HALF_THICKNESS[kind]} 0H${HALF_THICKNESS[kind]}`} />
          </g>
        ))}
      </svg>
    )
  }
}