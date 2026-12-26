import { type Handle } from "remix/component"

import { type PhotoListItem } from "../../data/photos.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"

export function PhotosPage(handle: Handle<{ photos: PhotoListItem[] }>) {
  return () => {
    const { photos } = handle.props
    return (
      <Document title="Fotky">
        <Page>
          <PageHeader>
            <PageTitle>Fotky</PageTitle>
            <PageActions>
              <ButtonLink href={routes.photos.add.href()} variant="primary">
                <IconPlus />
                Nahrát fotku
              </ButtonLink>
            </PageActions>
          </PageHeader>
          <PageBody>
            {photos.length > 0 ? (
              <ul>
                {photos.map((photo) => (
                  <li key={photo.id}>{photo.name}</li>
                ))}
              </ul>
            ) : (
              <p>Zatím tu nejsou žádné fotky.</p>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}