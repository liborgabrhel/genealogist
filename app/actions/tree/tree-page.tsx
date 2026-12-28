import { css, type Handle, type RemixNode } from "remix/component"
import { getContext } from "remix/middleware/async-context"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { readTreeScale } from "../../utils/tree-scale.ts"
import { Document } from "../document.tsx"
import { TreeCanvas } from "./tree-canvas.tsx"
import { layOutTree } from "./tree-layout.ts"
import { TreeLegend } from "./tree-legend.tsx"
import {
  CONTROLS_HEIGHT,
  LEGEND_HEIGHT,
  LOWEST_CANVAS,
} from "./tree-measures.ts"
import { TreePanel } from "./tree-panel.tsx"
import { TreeTitle } from "./tree-title.tsx"
import { type TreeView } from "./tree-view.ts"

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

/*
 * Only the page scrolls down (11l). The tree stands under the header while a longer panel goes by, and in a
 * window lower than the tree it stops with its last row in sight. A scrollbar that takes up space is not
 * counted into the height, so there the legend ends that much under the edge.
 */
const partsStyle = css({
  "--controls-height": `${CONTROLS_HEIGHT}px`,
  // With the header, the row over the canvas and the legend it fills the window.
  "--highest-canvas": `max(${LOWEST_CANVAS}px, 100svh - 65px - var(--controls-height) - ${LEGEND_HEIGHT}px)`,
  // Only the script scrolls a tree that is higher.
  "@media (scripting: none)": { "--highest-canvas": "9999px" },
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  "& > div": { minWidth: 0 },
  "@container (width >= 880px)": {
    gridTemplateColumns: "minmax(0, 1fr) 344px",
    // Under the header.
    minHeight: "calc(100dvh - 65px)",
    "& > div": {
      position: "sticky",
      top: "min(65px, 100dvh - var(--tree-height))",
      alignSelf: "start",
    },
  },
})

/** The tree around one person, its anchor, with the panel about them (11e, 11k). */
export function TreePage(handle: Handle<Props>) {
  return () => {
    const { dialog, isAnchorFocused = false, profile } = handle.props
    const { tree, view } = handle.props
    const layout = layOutTree(tree)
    const { anchor, role } = tree
    const { first_name, last_name } = anchor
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
          </PageHeader>
          <div mix={containerStyle}>
            <div
              mix={partsStyle}
              style={{
                "--canvas-height": `min(${layout.height}px, var(--highest-canvas))`,
                "--tree-height": `calc(var(--canvas-height) + ${LEGEND_HEIGHT}px + var(--controls-height))`,
              }}
            >
              <div data-tree-column="">
                <TreeCanvas
                  isAnchorFocused={isAnchorFocused}
                  layout={layout}
                  scale={readTreeScale(getContext().request)}
                  tree={tree}
                  view={view}
                />
                <TreeLegend />
              </div>
              <TreePanel profile={profile} view={view} />
            </div>
          </div>
        </Page>
      </Document>
    )
  }
}