import { type Handle } from "remix/component"

import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { EmptyNotice } from "../../ui/empty-notice/component.tsx"
import { IconUsers } from "../../ui/icon-users/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { Document } from "../document.tsx"

/** The tree of an archive without persons, which offers the same as their list (12m). */
export function EmptyTreePage(_: Handle) {
  return () => (
    <Document title="Rodokmen">
      <Page>
        <PageHeader>
          <PageTitle>Rodokmen</PageTitle>
        </PageHeader>
        <PageBody>
          <EmptyNotice>
            <IconUsers size={24} />
            <h2>Zatím tu nejsou žádné osoby</h2>
            <p>Stačí příjmení.</p>
            <ButtonLink href={routes.persons.add.href()} variant="primary">
              <IconPlus />
              Přidat osobu
            </ButtonLink>
          </EmptyNotice>
        </PageBody>
      </Page>
    </Document>
  )
}