import { css, type Handle } from "remix/component"

import { type Continuation } from "./find-continuations.ts"
import { type TreeLayout } from "./tree-layout.ts"
import { type LineKind, toPath } from "./tree-lines.ts"
import { GAP, HALF_NODE, NODE_HEIGHT } from "./tree-measures.ts"

type Props = {
  /** The lines of the ancestors and the descendants are. Otherwise they look as those of the siblings. */
  areThick: boolean
  continuations: Continuation[]
  layout: Pick<TreeLayout, "crossings" | "height" | "lines" | "width">
}

/** The kinds that lie over the thin lines, the later over the one before. A thick line has a thin one under it. */
const OVER_THIN: LineKind[] = ["missing", "former", "direct"]

/*
 * A transition waits anew only for another value. So the lines fade by a value that differs, not to be seen,
 * between a node and the ones next to it, over an empty place too, and whoever only walks through the tree
 * does not fade them. Once they have faded, they stay so on the way to the next node and do not flicker.
 */
const NEXT_TO_EACH_OTHER = [
  { place: "odd", row: "odd" },
  { place: "even", row: "odd" },
  { place: "odd", row: "even" },
  { place: "even", row: "even" },
]

/*
 * Beside a way that is seen, only the way is thick (11u). Each green line lies on a thin one, so it only
 * fades: its thickness is counted from the scale, and a transition of it would lag behind a zoom.
 */
function fadeBeside(resting: string, canvas = "") {
  const styles: Parameters<typeof css>[0] = {}
  for (const [index, { place, row }] of NEXT_TO_EACH_OTHER.entries()) {
    const node = `:nth-child(${row}) li:nth-child(${place} of :not([data-is-empty])) > ${resting}`
    styles[
      `[data-tree]${canvas}:has(> div > ${node} + [data-way]) & path[data-kind="direct"]`
    ] = { opacity: index / 1000, transitionDelay: "var(--rest)" }
  }
  return styles
}

/* In a smaller tree the lines stay as thick, because the thickness says something (11q). */
const linesStyle = css({
  position: "absolute",
  top: 0,
  left: "var(--tree-left)",
  pointerEvents: "none",
  "& > path": {
    fill: "none",
    stroke: "var(--g-line)",
    strokeWidth: "max(1.5px, 1.5px / var(--tree-scale))",
  },
  '& path[data-kind="direct"]': {
    stroke: "var(--g-lineage)",
    transition: "opacity var(--motion-short) var(--ease-change)",
    "@media (prefers-reduced-motion: reduce)": { transitionDuration: "0s" },
  },
  '& > path[data-kind="direct"]': {
    strokeWidth: "max(2.5px, 2.5px / var(--tree-scale))",
  },
  // Dashes and dots are as large and as far apart in a smaller tree, where shorter dashes would look like dots.
  '& > path[data-kind="missing"]': {
    strokeDasharray:
      "max(5px, 5px / var(--tree-scale)) max(4px, 4px / var(--tree-scale))",
  },
  // Not dashes, or the legend would call an empty place a former partner (11i).
  '& > path[data-kind="former"]': {
    stroke: "var(--g-line-former)",
    strokeWidth: "max(2px, 2px / var(--tree-scale))",
    strokeLinecap: "round",
    strokeDasharray: "0 max(5px, 5px / var(--tree-scale))",
    // From the partner, one is in the middle of the gap before them, where the line to the children begins.
    strokeDashoffset: `${-GAP / 2}px`,
  },
  '& > path[data-kind="continuation"]': {
    stroke: "var(--text-muted)",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  },
  // Where a line goes under another, it is as much wider and higher as the lines are.
  "& > g": {
    stroke: "var(--g-line)",
    strokeWidth: "max(6px, 3.5px / var(--tree-scale))",
    "& > path": { scale: "max(1, 1 / var(--tree-scale)) 1" },
    "& > path:first-child": {
      // Wider than that it would reach the next line.
      scale: "clamp(1, 1 / var(--tree-scale), 3) 1",
      stroke: "var(--bg-canvas)",
    },
  },
  "@media (hover: hover)": fadeBeside("a:hover"),
  // The pointer goes first.
  ...fadeBeside("a:focus-visible", ":not(:has(a:hover))"),
})

/** The piece of a line that goes over the gap, as wide as the line is at 100 %. */
const THIN_PIECE = "M-0.75 0H0.75"
const THICK_PIECE = "M-1.25 0H1.25"

/* Out of the middle of a node, over it and under it (11x). */
const ARROW_UP = "M0 -2v-14m-4 4l4 -4l4 4"
const ARROW_DOWN = "M0 2v14m-4 -4l4 4l4 -4"

/** The lines between the nodes, for the eye alone: a node says in words who it is to whom (11e). */
export function DrawnLines(handle: Handle<Props>) {
  return () => {
    const { areThick, continuations, layout } = handle.props
    const { crossings, height, lines, width } = layout
    const overThin = areThick
      ? OVER_THIN
      : OVER_THIN.filter((kind) => kind !== "direct")
    return (
      <svg
        aria-hidden="true"
        height={height}
        mix={linesStyle}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
      >
        {lines
          .filter(({ kind }) => kind !== "missing" && kind !== "former")
          .map(({ points }) => (
            <path d={toPath(points)} />
          ))}
        {overThin.flatMap((kind) =>
          lines
            .filter((line) => line.kind === kind)
            .map(({ points }) => (
              <path
                // Dots are counted from the start of a path, and only the end at the partner is always as long.
                d={toPath(kind === "former" ? points.toReversed() : points)}
                data-kind={kind}
              />
            ))
        )}
        {continuations.map(({ place, type }) => (
          <path
            d={type === "parent" ? ARROW_UP : ARROW_DOWN}
            data-kind="continuation"
            style={{
              translate: `${place.left + HALF_NODE}px ${place.top + (type === "parent" ? 0 : NODE_HEIGHT)}px`,
            }}
          />
        ))}
        {crossings.map(({ kind, left, top }) => (
          <g style={{ translate: `${left}px ${top}px` }}>
            <path d="M-5 0H5" />
            <path d={THIN_PIECE} />
            {areThick && kind === "direct" && (
              <path d={THICK_PIECE} data-kind="direct" />
            )}
          </g>
        ))}
      </svg>
    )
  }
}