import { css, type Handle } from "remix/component"

import { type PersonListItem } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { IconPlus } from "../../ui/icon-plus/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"

export function PersonsPage(handle: Handle<{ persons: PersonListItem[] }>) {
  return () => {
    const { persons } = handle.props
    return (
      <Document title="Osoby">
        <Page>
          <PageHeader>
            <PageTitle>Osoby</PageTitle>
            <PageActions>
              <ButtonLink href={routes.persons.add.href()} variant="primary">
                <IconPlus />
                Přidat osobu
              </ButtonLink>
            </PageActions>
          </PageHeader>
          <PageBody>
            {persons.length > 0 ? (
              <ul mix={css({ font: "var(--type-name)" })}>
                {persons.map((person) => (
                  <li key={person.id}>
                    {person.first_name} {person.last_name}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Zatím tu nejsou žádné osoby.</p>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}