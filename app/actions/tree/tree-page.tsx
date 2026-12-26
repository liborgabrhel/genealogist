import { type Handle, type RemixNode } from "remix/component"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { Document } from "../document.tsx"
import { TreeCanvas } from "./tree-canvas.tsx"
import { TreeLegend } from "./tree-legend.tsx"
import { TreeTitle } from "./tree-title.tsx"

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
}

/** The tree around one person, its anchor (11e). */
export function TreePage(handle: Handle<Props>) {
  return () => {
    const { dialog, isAnchorFocused = false, tree } = handle.props
    const { anchor, role } = tree
    const { first_name, last_name } = anchor
    const description =
      first_name === null ? (role ?? "křestní jméno neuvedeno") : undefined
    const title = `Rodokmen osoby ${writePersonName(first_name, last_name, description)}`
    return (
      <Document dialog={dialog} title={handle.props.title ?? title}>
        <Page>
          <PageHeader>
            <PageTitle>Rodokmen</PageTitle>
            <TreeTitle anchor={anchor} description={description} />
          </PageHeader>
          <TreeCanvas isAnchorFocused={isAnchorFocused} tree={tree} />
          <TreeLegend />
        </Page>
      </Document>
    )
  }
}