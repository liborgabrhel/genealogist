import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonListItem } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { IconPlus } from "../../ui/icon-plus/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { writePersonName } from "../../utils/person-name.ts"
import { Document } from "../document.tsx"

type Props = {
  /** A `Dialog` over the list. */
  dialog?: RemixNode
  persons: PersonListItem[]
  /** The name of the dialog, which is the page then. */
  title?: string
}

export function PersonsPage(handle: Handle<Props>) {
  return () => {
    const { dialog, persons, title = "Osoby" } = handle.props
    return (
      <Document dialog={dialog} title={title}>
        <Page>
          <PageHeader>
            <PageTitle>Osoby</PageTitle>
            <PageActions>
              <ButtonLink
                data-rmx-reset-scroll="manual"
                href={routes.persons.add.href()}
                variant="primary"
              >
                <IconPlus />
                Přidat osobu
              </ButtonLink>
            </PageActions>
          </PageHeader>
          <PageBody>
            {persons.length > 0 ? (
              <ul mix={css({ font: "var(--type-name)" })}>
                {persons.map(({ first_name, id, last_name }) => (
                  <li key={id}>
                    <a
                      data-rmx-reset-scroll="manual"
                      href={routes.persons.edit.href({ personId: id })}
                    >
                      {writePersonName(first_name, last_name)}
                    </a>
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