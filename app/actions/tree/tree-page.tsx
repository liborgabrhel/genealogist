import { type Handle } from "remix/component"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { Document } from "../document.tsx"
import { TreeCanvas } from "./tree-canvas.tsx"
import { TreeLegend } from "./tree-legend.tsx"
import { TreeTitle } from "./tree-title.tsx"

type Props = {
  /** Somebody came here from another tree, so they go on from the person they chose. */
  isAnchorFocused: boolean
  tree: FamilyTree
}

/** The tree around one person, its anchor (11e). */
export function TreePage(handle: Handle<Props>) {
  return () => {
    const { isAnchorFocused, tree } = handle.props
    const { anchor, roles } = tree
    const { first_name, id, last_name } = anchor
    const description =
      first_name === null
        ? (roles.get(id) ?? "křestní jméno neuvedeno")
        : undefined
    return (
      <Document
        title={`Rodokmen osoby ${writePersonName(first_name, last_name, description)}`}
      >
        <Page>
          <PageHeader>
            <PageTitle>Rodokmen</PageTitle>
            <TreeTitle anchor={anchor} description={description} />
          </PageHeader>
          {/* Another one for each person, so that it opens with them in the middle. */}
          <TreeCanvas key={id} isAnchorFocused={isAnchorFocused} tree={tree} />
          <TreeLegend />
        </Page>
      </Document>
    )
  }
}