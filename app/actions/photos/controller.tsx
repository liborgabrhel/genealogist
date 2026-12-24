import { createController } from "remix/router"

import { isPhotoKnown, listPhotos } from "../../data/photos.server.ts"
import { routes } from "../../routes.ts"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Document } from "../document.tsx"
import { renderMissingRecord } from "../missing-record.tsx"
import { openPhotoForm, submitPhotoForm } from "./add-photo.tsx"
import { PhotosPage } from "./photos-page.tsx"

export default createController(routes.photos, {
  actions: {
    async index({ database, render }) {
      return render(<PhotosPage photos={await listPhotos(database)} />)
    },

    add: openPhotoForm,
    create: submitPhotoForm,

    async edit({ database, params, render }) {
      if (!(await isPhotoKnown(database, params.photoId))) {
        return renderMissingRecord(
          { render },
          { id: params.photoId, kind: "photo" }
        )
      }
      return render(
        <Document title="Upravit fotku">
          <Page>
            <PageHeader>
              <PageTitle>Upravit fotku</PageTitle>
            </PageHeader>
          </Page>
        </Document>
      )
    },
  },
})