import { createController } from "remix/router"

import { listPhotos } from "../../data/photos.server.ts"
import { routes } from "../../routes.ts"
import { Document } from "../document.tsx"
import { openPhotoForm, submitPhotoForm } from "./add-photo.tsx"
import { PhotosPage } from "./photos-page.tsx"

export default createController(routes.photos, {
  actions: {
    async index({ database, render }) {
      return render(<PhotosPage photos={await listPhotos(database)} />)
    },

    add: openPhotoForm,
    create: submitPhotoForm,

    edit({ render }) {
      return render(
        <Document>
          <section>
            <h2>Edit Photo</h2>
          </section>
        </Document>
      )
    },
  },
})