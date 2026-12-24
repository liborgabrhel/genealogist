import { type Database, inList } from "remix/data-table"

import { slugify } from "../utils/slugify.ts"
import { runTransaction } from "./database.server.ts"
import { newRow } from "./new-row.ts"
import {
  personPhotos,
  persons,
  photos,
  type PhotoRow,
  photoTypes,
  type PhotoTypeRow,
} from "./tables.ts"

export type PhotoListItem = Pick<PhotoRow, "id" | "name">

export type PhotoTypeListItem = Pick<PhotoTypeRow, "id" | "name">

/** The type a new photo gets: an existing one, a new one by its name, or none. */
export type PhotoTypeChoice = { id: string } | { name: string } | null

export type NewPhoto = {
  name: string
  description: string | null
  file: File
  note: string | null
  type: PhotoTypeChoice
  personsToConnect: string[]
}

export function listPhotos(database: Database): Promise<PhotoListItem[]> {
  return database
    .query(photos)
    .select("id", "name")
    .orderBy("created_at", "desc")
    .all()
}

export async function isPhotoKnown(
  database: Database,
  id: string
): Promise<boolean> {
  return (await database.query(photos).where({ id }).count()) > 0
}

export function listPhotoTypes(
  database: Database
): Promise<PhotoTypeListItem[]> {
  return database.query(photoTypes).select("id", "name").orderBy("name").all()
}

/** What the form names that is not in the database (any more). */
export async function findPhotoConflicts(
  database: Database,
  photo: Pick<NewPhoto, "type" | "personsToConnect">
) {
  const { type, personsToConnect } = photo
  const foundPersons =
    personsToConnect.length === 0
      ? []
      : await database
          .query(persons)
          .select("id")
          .where(inList("id", personsToConnect))
          .all()

  return {
    isTypeMissing:
      type !== null &&
      "id" in type &&
      (await database.find(photoTypes, type.id)) === null,
    isTypeTaken:
      type !== null &&
      "name" in type &&
      (await database.findOne(photoTypes, { where: { name: type.name } })) !==
        null,
    isPersonMissing: foundPersons.length !== personsToConnect.length,
  }
}

/** Writes a photo with its file, its new type if it has one, and the persons in it. */
export async function createPhoto(
  database: Database,
  photo: NewPhoto
): Promise<void> {
  // Read before the transaction, which holds every other write while it is open.
  const content = await photo.file.bytes()

  await runTransaction(database, async (transaction) => {
    const photoRow = newRow()
    let typeId: string | null = null
    if (photo.type !== null && "id" in photo.type) typeId = photo.type.id
    if (photo.type !== null && "name" in photo.type) {
      const typeRow = { ...newRow(), name: photo.type.name }
      await transaction.create(photoTypes, typeRow)
      typeId = typeRow.id
    }

    await transaction.create(photos, {
      ...photoRow,
      name: photo.name,
      description: photo.description,
      alt_text: photo.description,
      file_name: `${slugify(photo.name)}-${photoRow.id}`,
      content_type: photo.file.type,
      type_id: typeId,
      note: photo.note,
      content,
    })

    if (photo.personsToConnect.length > 0) {
      await transaction.createMany(
        personPhotos,
        photo.personsToConnect.map((id) => ({
          person_id: id,
          photo_id: photoRow.id,
        }))
      )
    }
  })
}