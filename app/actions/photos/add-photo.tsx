import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { listPersons } from "../../data/persons.server.ts"
import {
  createPhoto,
  findPhotoConflicts,
  listPhotoTypes,
  type NewPhoto,
} from "../../data/photos.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { AddPhotoPage } from "./add-photo-page.tsx"
import {
  parsePhotoForm,
  type PhotoValues,
  readPhotoValues,
} from "./photo-form.ts"

type PageContext = Pick<AppContext, "database" | "render">

/** Shows the empty form. */
export const openPhotoForm = createAction(routes.photos.add, (context) =>
  renderPhotoForm(context, { status: 200 })
)

/** Saves the photo, or returns the form with what is wrong with it. */
export const submitPhotoForm = createAction(
  routes.photos.create,
  async (context) => {
    const { database, formData } = context
    const { errors, photo } = parsePhotoForm(formData)

    if (photo !== undefined) {
      Object.assign(errors, await findConflictErrors(context, photo))
      if (Object.keys(errors).length === 0) {
        await createPhoto(database, photo)
        return redirect(routes.photos.index.href(), 303)
      }
    }

    return renderPhotoForm(context, {
      errors,
      status: 400,
      values: readPhotoValues(formData),
    })
  }
)

/** Returns the form when its file was over the limit, which left the rest of it unread. */
export function refuseLargePhoto(context: PageContext, limit: string) {
  return renderPhotoForm(context, {
    errors: { file: [`File must be at most ${limit}`] },
    status: 413,
  })
}

async function renderPhotoForm(
  { database, render }: PageContext,
  options: { errors?: FieldErrors; status: number; values?: PhotoValues }
) {
  const { errors, status, values } = options
  return render(
    <AddPhotoPage
      errors={errors}
      persons={await listPersons(database, "first_name")}
      types={await listPhotoTypes(database)}
      values={values}
    />,
    { status }
  )
}

async function findConflictErrors(
  { database }: PageContext,
  photo: NewPhoto
): Promise<FieldErrors> {
  const conflicts = await findPhotoConflicts(database, photo)
  const errors: FieldErrors = {}
  if (conflicts.isTypeMissing) {
    errors["typeToConnect"] = ["The selected type no longer exists"]
  }
  if (conflicts.isTypeTaken) {
    errors["typeToCreate.name"] = ["This type already exists"]
  }
  if (conflicts.isPersonMissing) {
    errors[""] = ["A selected person no longer exists"]
  }
  return errors
}