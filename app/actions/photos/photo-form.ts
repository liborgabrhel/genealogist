import * as schema from "remix/data-schema"
import * as formSchema from "remix/data-schema/form-data"

import {
  type NewPhoto,
  type PhotoTypeChoice,
} from "../../data/photos.server.ts"
import {
  chosenIds,
  type FieldErrors,
  optionalText,
  readText,
  readTexts,
  requiredText,
  toFieldErrors,
} from "../../utils/form-values.ts"

/** The texts of the form as somebody typed them; a browser never takes the file back. */
export type PhotoValues = {
  name: string
  description: string
  typeToConnect: string
  typeToCreate: string
  note: string
  personsToConnect: string[]
}

const FILE_MESSAGE = "Vyber soubor"

const photoForm = formSchema.object({
  name: formSchema.field(requiredText()),
  description: formSchema.field(optionalText),
  typeToConnect: formSchema.field(optionalText),
  // Sent only while a new type is being named, which then needs its name.
  "typeToCreate.name": formSchema.field(schema.optional(requiredText())),
  file: formSchema.file(
    schema
      // A file input nobody filled in sends an empty file.
      .optional(schema.instanceof_(File))
      .refine((file) => file !== undefined && file.size > 0, FILE_MESSAGE)
      .refine(
        (file) =>
          file === undefined ||
          file.size === 0 ||
          file.type.startsWith("image/"),
        "Soubor musí být obrázek"
      )
  ),
  note: formSchema.field(optionalText),
  personsToConnect: formSchema.fields(chosenIds),
})

/** Reads the form: the photo it describes, or what is wrong with it by the field's name. */
export function parsePhotoForm(formData: FormData): {
  errors: FieldErrors
  photo?: NewPhoto
} {
  const parsed = schema.parseSafe(photoForm, formData)
  if (!parsed.success) return { errors: toFieldErrors(parsed.issues) }

  const {
    file,
    typeToConnect,
    "typeToCreate.name": newTypeName,
    ...rest
  } = parsed.value
  if (file === undefined) return { errors: { file: [FILE_MESSAGE] } }

  // The page shows one of the two fields at a time, the new type's in place of the select.
  let type: PhotoTypeChoice = null
  if (newTypeName !== undefined) type = { name: newTypeName }
  else if (typeToConnect !== null) type = { id: typeToConnect }

  return { errors: {}, photo: { ...rest, file, type } }
}

export function readPhotoValues(formData: FormData): PhotoValues {
  return {
    name: readText(formData, "name"),
    description: readText(formData, "description"),
    typeToConnect: readText(formData, "typeToConnect"),
    typeToCreate: readText(formData, "typeToCreate.name"),
    note: readText(formData, "note"),
    personsToConnect: readTexts(formData, "personsToConnect"),
  }
}