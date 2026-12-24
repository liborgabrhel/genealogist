import { css, type Handle } from "remix/component"

import { type PersonListItem } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"

export function PersonsPage(handle: Handle<{ persons: PersonListItem[] }>) {
  return () => {
    const { persons } = handle.props
    return (
      <Document title="Persons">
        <Page>
          <PageHeader>
            <h2>Persons</h2>
            <a href={routes.persons.add.href()}>+ Add Person</a>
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
              <p>No persons found</p>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}