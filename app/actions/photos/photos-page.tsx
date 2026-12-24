import { type Handle } from "remix/component"

import { type PhotoListItem } from "../../data/photos.server.ts"
import { routes } from "../../routes.ts"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"

export function PhotosPage(handle: Handle<{ photos: PhotoListItem[] }>) {
  return () => {
    const { photos } = handle.props
    return (
      <Document title="Photos">
        <Page>
          <PageHeader>
            <h2>Photos</h2>
            <a href={routes.photos.add.href()}>+ Add Photo</a>
          </PageHeader>
          <PageBody>
            {photos.length > 0 ? (
              <ul>
                {photos.map((photo) => (
                  <li key={photo.id}>{photo.name}</li>
                ))}
              </ul>
            ) : (
              <p>No photos found</p>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}