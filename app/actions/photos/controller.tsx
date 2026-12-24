import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import { listPersons } from "../../data/persons.server.ts"
import {
  createPhoto,
  findPhotoConflicts,
  listPhotos,
  listPhotoTypes,
} from "../../data/photos.server.ts"
import { routes } from "../../routes.ts"
import { Document } from "../document.tsx"
import { AddPhotoPage } from "./add-photo-page.tsx"
import { parsePhotoForm, readPhotoValues } from "./photo-form.ts"
import { PhotosPage } from "./photos-page.tsx"

export default createController(routes.photos, {
  actions: {
    async index({ db, render }) {
      return render(<PhotosPage photos={await listPhotos(db)} />)
    },

    async add({ db, render }) {
      return render(
        <AddPhotoPage
          persons={await listPersons(db)}
          types={await listPhotoTypes(db)}
        />
      )
    },

    async create({ db, formData, render }) {
      const { errors, photo } = parsePhotoForm(formData)

      if (photo !== undefined) {
        const conflicts = await findPhotoConflicts(db, photo)
        if (conflicts.isTypeMissing) {
          errors["typeToConnect"] = ["The selected type no longer exists"]
        }
        if (conflicts.isTypeTaken) {
          errors["typeToCreate.name"] = ["This type already exists"]
        }
        if (conflicts.isPersonMissing) {
          errors[""] = ["A selected person no longer exists"]
        }
        if (Object.keys(errors).length === 0) {
          await createPhoto(db, photo)
          return redirect(routes.photos.index.href(), 303)
        }
      }

      return render(
        <AddPhotoPage
          errors={errors}
          persons={await listPersons(db)}
          types={await listPhotoTypes(db)}
          values={readPhotoValues(formData)}
        />,
        { status: 400 }
      )
    },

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