import { css, type Handle, type RemixNode } from "remix/component"
import { getContext } from "remix/middleware/async-context"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { getRecordCounts } from "../../middleware/count-for-panel.ts"
import { routes } from "../../routes.ts"
import { PageCount } from "../../ui/page-count/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { readTreeScale } from "../../utils/tree-scale.ts"
import { Document } from "../document.tsx"
import { findMarks } from "./find-marks.ts"
import { listPeople } from "./list-people.ts"
import { TreeCanvas } from "./tree-canvas.tsx"
import { layOutTree } from "./tree-layout.ts"
import { TreeLegend } from "./tree-legend.tsx"
import {
  CHOICE_HEIGHT,
  CONTROLS_HEIGHT,
  FORMER_SAMPLES,
  LEGEND_HEIGHT,
  LEGEND_LINE,
  LOWEST_CANVAS,
  ONE_LINE_FORMER_LEGEND,
  ONE_LINE_LEGEND,
  PANEL_WIDTH,
  TWO_LINE_LEGEND,
  WIDE_CANVAS,
} from "./tree-measures.ts"
import { TreePanel } from "./tree-panel.tsx"
import { TreeTitle } from "./tree-title.tsx"
import { type TreeView } from "./tree-view.ts"
import { writePeopleCount } from "./write-people-count.ts"

type Props = {
  /** A `Dialog` over the page. */
  dialog?: RemixNode
  /** Somebody came here from another tree, so they go on from the person they chose. */
  isAnchorFocused?: boolean
  /** What the panel says about the anchor. */
  profile: PersonProfile
  /** The name of the dialog, which is the page then. */
  title?: string
  tree: FamilyTree
  view: TreeView
}

const containerStyle = css({ containerType: "inline-size" })

const TWO_LINES = { "--legend-height": `${LEGEND_HEIGHT + LEGEND_LINE}px` }
const THREE_LINES = {
  "--legend-height": `${LEGEND_HEIGHT + 2 * LEGEND_LINE}px`,
}
const FOUR_LINES = {
  "--legend-height": `${LEGEND_HEIGHT + 3 * LEGEND_LINE}px`,
}

/*
 * Only the page scrolls down (11l). The tree stands under the header while a longer panel goes by, and in a
 * window lower than the tree it stops with its last row in sight. A scrollbar that takes up space is not
 * counted into the height, so there the legend ends that much under the edge.
 */
const partsStyle = css({
  "--controls-height": `${CONTROLS_HEIGHT}px`,
  "--legend-height": `${LEGEND_HEIGHT}px`,
  // With the header, the row over the canvas and the legend it fills the window.
  "--highest-canvas": `max(${LOWEST_CANVAS}px, 100svh - 65px - var(--controls-height) - var(--legend-height))`,
  // Only the script scrolls a tree that is higher.
  "@media (scripting: none)": { "--highest-canvas": "9999px" },
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  "& > div": { minWidth: 0 },
  // The switches of the legend go to a second line and then to a third. On a phone, where each has a line of
  // its own, only the samples over them are counted.
  [`@container (width < ${ONE_LINE_LEGEND}px)`]: TWO_LINES,
  "@media (width >= 48rem)": {
    [`@container (width < ${TWO_LINE_LEGEND}px)`]: THREE_LINES,
  },
  // Beside the panel the canvas is as narrow again.
  [`@container (880px <= width < ${ONE_LINE_LEGEND + PANEL_WIDTH}px)`]:
    TWO_LINES,
  [`@container (880px <= width < ${TWO_LINE_LEGEND + PANEL_WIDTH}px)`]:
    THREE_LINES,
  // The sample of a former partner makes it longer. On a phone it fits beside the one before it.
  "&[data-has-former]": {
    [`@container (width < ${ONE_LINE_FORMER_LEGEND}px)`]: TWO_LINES,
    "@media (width >= 48rem)": {
      [`@container (width < ${TWO_LINE_LEGEND}px)`]: THREE_LINES,
      [`@container (width < ${FORMER_SAMPLES}px)`]: FOUR_LINES,
    },
    [`@container (880px <= width < ${ONE_LINE_FORMER_LEGEND + PANEL_WIDTH}px)`]:
      TWO_LINES,
    [`@container (880px <= width < ${TWO_LINE_LEGEND + PANEL_WIDTH}px)`]:
      THREE_LINES,
    [`@container (880px <= width < ${FORMER_SAMPLES + PANEL_WIDTH}px)`]:
      FOUR_LINES,
  },
  // There the choice of generations, a row of its own, stands with the others. Without a script it is alone.
  [`@container (880px <= width < ${WIDE_CANVAS + PANEL_WIDTH}px)`]: {
    "--controls-height": `${CONTROLS_HEIGHT + CHOICE_HEIGHT}px`,
    "@media (scripting: none)": { "--controls-height": `${CHOICE_HEIGHT}px` },
  },
  "@container (width >= 880px)": {
    gridTemplateColumns: `minmax(0, 1fr) ${PANEL_WIDTH}px`,
    // Under the header.
    minHeight: "calc(100dvh - 65px)",
    "& > div": {
      position: "sticky",
      top: "min(65px, 100dvh - var(--tree-height))",
      alignSelf: "start",
    },
  },
})

/* The rows over the canvas ask how wide it is. */
const columnStyle = css({
  containerName: "tree-column",
  containerType: "inline-size",
})

/** The tree around one person, its anchor, with the panel about them (11e, 11k). */
export function TreePage(handle: Handle<Props>) {
  return () => {
    const { dialog, isAnchorFocused = false, profile } = handle.props
    const { tree, view } = handle.props
    const layout = layOutTree(tree)
    const hasFormer = layout.lines.some(({ kind }) => kind === "former")
    const { anchor, role } = tree
    const { first_name, last_name } = anchor
    const people = listPeople(layout, anchor)
    const marks = findMarks(people, tree)
    const shown = people.length
    const count = writePeopleCount(shown, getRecordCounts()?.persons ?? shown)
    const description =
      first_name === null ? (role ?? "křestní jméno neuvedeno") : undefined
    const title = `Rodokmen osoby ${writePersonName(first_name, last_name, description)}`
    return (
      <Document
        dialog={dialog}
        path={routes.tree.index.href({ treePersonId: anchor.id })}
        title={handle.props.title ?? title}
      >
        <Page>
          <PageHeader>
            <PageTitle>Rodokmen</PageTitle>
            <TreeTitle anchor={anchor} description={description} />
            <PageCount description={`V rodokmenu ${count} v archivu`}>
              {count}
            </PageCount>
          </PageHeader>
          <div mix={containerStyle}>
            <div
              data-has-former={hasFormer ? "" : undefined}
              mix={partsStyle}
              style={{
                "--canvas-height": `min(${layout.height}px, var(--highest-canvas))`,
                "--tree-height": `calc(var(--canvas-height) + var(--legend-height) + var(--controls-height))`,
              }}
            >
              <div data-tree-column="" mix={columnStyle}>
                <TreeCanvas
                  count={count}
                  isAnchorFocused={isAnchorFocused}
                  layout={layout}
                  marks={marks}
                  scale={readTreeScale(getContext().request)}
                  tree={tree}
                  view={view}
                />
                <TreeLegend
                  hasFormer={hasFormer}
                  marks={marks}
                  treePersonId={anchor.id}
                  view={view}
                />
              </div>
              <TreePanel profile={profile} view={view} />
            </div>
          </div>
        </Page>
      </Document>
    )
  }
}