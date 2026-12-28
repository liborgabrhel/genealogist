import { css, type Handle } from "remix/component"

import { IconArrowUp } from "../../ui/icon-arrow-up/component.tsx"
import { type Marks } from "./find-marks.ts"
import { LegendSwitch } from "./legend-switch.tsx"
import { NodeMark } from "./node-mark.tsx"
import {
  FORMER_SAMPLES,
  ONE_LINE_FORMER_LEGEND,
  ONE_LINE_LEGEND,
} from "./tree-measures.ts"
import { type TreeView } from "./tree-view.ts"

type Props = {
  /** A line leads to a former partner, so the legend says what it means. */
  hasFormer: boolean
  marks: Marks
  treePersonId: string
  view: TreeView
}

/*
 * As high as `LEGEND_HEIGHT` and `LEGEND_LINE` say. The switches are a list of their own, so that they go to
 * the second line together (11ab), at a width that `tree-page.tsx` knows, whatever the numbers in them are.
 */
const legendStyle = css({
  display: "flex",
  flexDirection: "column",
  columnGap: "18px",
  padding: "var(--space-1) var(--space-6)",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-surface)",
  color: "var(--text-secondary)",
  font: "var(--type-detail)",
  "@media (width < 48rem)": { padding: "var(--space-2) var(--space-4)" },
  [`@container tree-column (width >= ${ONE_LINE_LEGEND}px)`]: {
    flexDirection: "row",
  },
  [`@container tree-column (width < ${ONE_LINE_FORMER_LEGEND}px)`]: {
    "&[data-has-former]": { flexDirection: "column" },
  },
  "& > ul": {
    display: "flex",
    flexWrap: "wrap",
    columnGap: "18px",
    margin: 0,
    padding: 0,
    listStyle: "none",
    "& > li": {
      display: "inline-flex",
      alignItems: "center",
      gap: "var(--space-2)",
      minHeight: "32px",
    },
    "@media (width < 48rem)": {
      "& > li:has(button)": { flexBasis: "100%", "& > form": { flex: 1 } },
    },
    // It breaks at the width the page counts with, not where the letters of a system happen to end.
    "@media (width >= 48rem)": {
      [`@container tree-column (width < ${FORMER_SAMPLES}px)`]: {
        '& > li:has([data-sample="former"])': { flexBasis: "100%" },
      },
    },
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
  // The dots of the line at 100 %.
  '&[data-sample="former"]': {
    height: "2px",
    border: 0,
    background:
      "radial-gradient(circle closest-side, var(--g-line-former) 90%, transparent) center / 5px 2px repeat-x",
  },
})

const arrowStyle = css({ color: "var(--text-muted)" })

const SAMPLES = [
  { key: "male", text: "muž" },
  { key: "female", text: "žena" },
  { key: "unstated", text: "pohlaví neuvedeno" },
  { key: "continuation", text: "pokračuje v archivu" },
]
/* The last one, so that the others stay in their places from tree to tree. */
const FORMER_SAMPLE = { key: "former", text: "bývalí partneři" }

/**
 * What the shapes, the arrow, the lines and the marks of the tree mean (11e, 11i, 11x). The thick line and
 * the marks are turned on and off here, and their samples stay the same, because they say what comes back
 * (11ab).
 */
export function TreeLegend(handle: Handle<Props>) {
  return () => {
    const { hasFormer, marks, treePersonId, view } = handle.props
    const { areLinesThick, isIncompleteMarked, isParentlessMarked } = view
    const samples = hasFormer ? [...SAMPLES, FORMER_SAMPLE] : SAMPLES
    return (
      <div
        data-has-former={hasFormer ? "" : undefined}
        data-tree-legend=""
        mix={legendStyle}
      >
        <ul role="list">
          {samples.map(({ key, text }) => (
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
        <ul role="list">
          <li>
            <LegendSwitch
              isOn={areLinesThick}
              purpose="zvýraznit čáry"
              title="předci a potomci, zvýraznit čáry"
              treePersonId={treePersonId}
              view={{ ...view, areLinesThick: !areLinesThick }}
            >
              <span data-sample="direct" mix={sampleStyle} />
              předci a potomci
            </LegendSwitch>
          </li>
          <li>
            <LegendSwitch
              count={marks.parentless.size}
              isOn={isParentlessMarked}
              purpose="zobrazit značky"
              treePersonId={treePersonId}
              view={{ ...view, isParentlessMarked: !isParentlessMarked }}
            >
              <NodeMark mark="parentless" />
              rodiče neuvedeni
            </LegendSwitch>
          </li>
          <li>
            <LegendSwitch
              count={marks.incomplete.size}
              isOn={isIncompleteMarked}
              purpose="zobrazit značky"
              // The words do not say which years count.
              title="Chybí křestní jméno, rok narození nebo rok úmrtí. U žijících se rok úmrtí nepočítá. Samotný odhad pro řazení rok nenahrazuje."
              treePersonId={treePersonId}
              view={{ ...view, isIncompleteMarked: !isIncompleteMarked }}
            >
              <NodeMark mark="incomplete" />
              chybí jméno či rok
            </LegendSwitch>
          </li>
        </ul>
      </div>
    )
  }
}