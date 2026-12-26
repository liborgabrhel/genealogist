import { type Handle } from "remix/component"

import { type FamilyTree } from "../../data/family-tree.server.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"

export function TreePage(_: Handle<{ tree: FamilyTree }>) {
  return () => (
    <Document title="Rodokmen">
      <Page>
        <PageHeader>
          <PageTitle>Rodokmen</PageTitle>
        </PageHeader>
      </Page>
    </Document>
  )
}