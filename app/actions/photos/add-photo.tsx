import { createAction } from "remix/router"

import { findPersonChoices } from "../../data/person-choices.server.ts"
import {
  createPhoto,
  findPhotoConflicts,
  listPhotoTypes,
  type NewPhoto,
} from "../../data/photos.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { refuseSave } from "../refuse-save.ts"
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
    const values = readPhotoValues(formData)
    const { errors, photo } = parsePhotoForm(formData)
    // Also beside another error: the form comes back without whoever is gone, and has to say so.
    const choices = photo ?? {
      type: null,
      personsToConnect: [...new Set(values.personsToConnect)],
    }
    Object.assign(errors, await findConflictErrors(context, choices))

    if (photo === undefined || Object.keys(errors).length > 0) {
      return renderPhotoForm(context, { errors, status: 400, values })
    }

    const refusal = await refuseSave(() => createPhoto(database, photo))
    if (refusal !== undefined) {
      return renderPhotoForm(context, {
        canRetry: true,
        errors: { "": [refusal] },
        status: 503,
        values,
      })
    }
    return redirectWithMessage(routes.photos.index.href(), {
      text: `Uloženo — nová fotka ${photo.name}`,
      tone: "info",
    })
  }
)

/** Returns the form when its file was over the limit, which left the rest of it unread. */
export function refuseLargePhoto(context: PageContext, limit: string) {
  return renderPhotoForm(context, {
    errors: { file: [`Soubor může mít nejvýš ${limit}`] },
    status: 413,
  })
}

async function renderPhotoForm(
  { database, render }: PageContext,
  options: {
    canRetry?: boolean
    errors?: FieldErrors
    status: number
    values?: PhotoValues
  }
) {
  const { canRetry, errors, status, values } = options
  return render(
    <AddPhotoPage
      canRetry={canRetry}
      errors={errors}
      persons={await findPersonChoices(database)}
      types={await listPhotoTypes(database)}
      values={values}
    />,
    { status }
  )
}

async function findConflictErrors(
  { database }: PageContext,
  photo: Pick<NewPhoto, "personsToConnect" | "type">
): Promise<FieldErrors> {
  const conflicts = await findPhotoConflicts(database, photo)
  const errors: FieldErrors = {}
  if (conflicts.isTypeMissing) {
    errors["typeToConnect"] = ["Vybraný typ už neexistuje"]
  }
  if (conflicts.isTypeTaken) {
    errors["typeToCreate.name"] = ["Tento typ už existuje"]
  }
  if (conflicts.isPersonMissing) {
    errors[""] = [
      "Fotka se neuložila. Ve výběru byl někdo, kdo už v archivu není. Zkontroluj výběr a ulož fotku znovu.",
    ]
  }
  return errors
}