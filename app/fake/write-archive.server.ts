import { type Database } from "remix/data-table"

import { toSpanColumns } from "../data/date-columns.ts"
import { type EventRole } from "../data/event-columns.ts"
import { listEventTypes, saveEventTypes } from "../data/event-types.server.ts"
import { newRow } from "../data/new-row.ts"
import {
  documents,
  documentTypes,
  events,
  personDocuments,
  personEvents,
  personPhotos,
  personProfessions,
  personResidences,
  persons,
  photos,
  photoTypes,
  professions,
  relationships,
  relationshipTypes,
  residences,
} from "../data/tables.ts"
import { type DateSpan, readDateSpan } from "../utils/public/date-text.ts"
import { type FakeArchive } from "./fake-archive.ts"
import { drawFakePdf } from "./fake-pdf.ts"
import { drawFakePicture } from "./fake-picture.ts"

/** Rows named once each, and the id behind every name. */
function namedRows(names: Iterable<string>) {
  const rows = [...new Set(names)].map((name) => ({ ...newRow(), name }))
  return { ids: new Map(rows.map(({ id, name }) => [name, id])), rows }
}

function idOf(ids: Map<string, string>, name: string): string {
  const id = ids.get(name)
  if (id === undefined) throw new Error(`Nothing is named "${name}".`)
  return id
}

function readDate(text: string): DateSpan {
  const date = readDateSpan(text)
  if (date === undefined) throw new Error(`"${text}" is not a date.`)
  return date
}

/** Creates the types the app does not come with, and returns every type's id by its key or name. */
async function writeEventTypes(
  transaction: Database,
  { events }: FakeArchive
): Promise<Map<string, string>> {
  const builtIn = (await listEventTypes(transaction)).flatMap(({ id, key }) =>
    key === null ? [] : [[key, id] as [string, string]]
  )
  const ids = new Map(builtIn)
  const names = events.map(({ type }) => type).filter((type) => !ids.has(type))
  return new Map([...ids, ...(await saveEventTypes(transaction, names))])
}

/** Writes a described archive into an empty, migrated database. */
export async function writeArchive(
  database: Database,
  archive: FakeArchive
): Promise<void> {
  const professionRows = namedRows(
    archive.persons.flatMap((person) => person.professions ?? [])
  )
  const photoTypeRows = namedRows(
    archive.photos.flatMap(({ type }) => (type === null ? [] : [type]))
  )
  const documentTypeRows = namedRows(archive.documents.map(({ type }) => type))
  const relationshipTypeRows = namedRows(
    archive.persons.length > 0 ? ["parent", "child", "spouse"] : []
  )
  const relate = (source: string, target: string, type: string) => ({
    ...newRow(),
    source_person_id: source,
    target_person_id: target,
    type_id: idOf(relationshipTypeRows.ids, type),
  })

  await database.transaction(async (transaction) => {
    const eventTypeIds = await writeEventTypes(transaction, archive)
    const eventRows = archive.events.map((event) => ({
      ...newRow(),
      name: event.name ?? null,
      type_id: idOf(eventTypeIds, event.type),
      ...toSpanColumns(readDate(event.date)),
      place: event.place ?? null,
      note: event.note ?? null,
    }))

    await transaction.createMany(professions, professionRows.rows)
    await transaction.createMany(photoTypes, photoTypeRows.rows)
    await transaction.createMany(documentTypes, documentTypeRows.rows)
    await transaction.createMany(relationshipTypes, relationshipTypeRows.rows)

    await transaction.createMany(
      persons,
      archive.persons.map((person) => ({
        ...newRow(),
        id: person.key,
        first_name: person.firstName,
        last_name: person.lastName,
        birth_last_name: person.birthLastName ?? null,
        is_alive: person.isAlive,
        gender: person.gender,
        nationality: person.nationality ?? null,
        religious_affiliation: person.religiousAffiliation ?? null,
        note: person.note ?? null,
      }))
    )
    // A relationship is written from both sides, as the design has it (14a).
    await transaction.createMany(relationships, [
      ...archive.persons.flatMap(({ key, parents }) =>
        parents.flatMap((parent) => [
          relate(parent, key, "parent"),
          relate(key, parent, "child"),
        ])
      ),
      ...archive.marriages.flatMap(([first, second]) => [
        relate(first, second, "spouse"),
        relate(second, first, "spouse"),
      ]),
    ])
    await transaction.createMany(
      personProfessions,
      archive.persons.flatMap((person) =>
        (person.professions ?? []).map((name) => ({
          person_id: person.key,
          profession_id: idOf(professionRows.ids, name),
        }))
      )
    )

    await transaction.createMany(events, eventRows)
    await transaction.createMany(
      personEvents,
      archive.events.flatMap(
        ({ persons: owners, related = [], unrecorded = [] }, index) => {
          const link = (role: EventRole | null) => (person: string) => ({
            person_id: person,
            event_id: eventRows[index]!.id,
            role,
          })
          return [
            ...owners.map(link("own")),
            ...related.map(link("related")),
            ...unrecorded.map(link(null)),
          ]
        }
      )
    )

    await transaction.createMany(
      residences,
      archive.residences.map((residence) => ({
        ...newRow(),
        id: residence.key,
        name: residence.name,
        description: residence.description ?? null,
        building_number: residence.buildingNumber ?? null,
        street: residence.street ?? null,
        city: residence.city,
        postal_code: residence.postalCode ?? null,
        country: "Česko",
        coordinates: residence.coordinates ?? null,
      }))
    )
    await transaction.createMany(
      personResidences,
      archive.residences.flatMap((residence) =>
        residence.persons.map((person) => ({
          person_id: person,
          residence_id: residence.key,
        }))
      )
    )

    // One at a time: a statement with every file in it would be megabytes long.
    for (const [index, photo] of archive.photos.entries()) {
      await transaction.create(photos, {
        ...newRow(),
        id: photo.key,
        name: photo.name,
        description: photo.description ?? null,
        alt_text: photo.description ?? null,
        file_name: photo.key,
        content_type: "image/png",
        type_id:
          photo.type === null ? null : idOf(photoTypeRows.ids, photo.type),
        note: photo.note ?? null,
        content: drawFakePicture(index),
      })
    }
    await transaction.createMany(
      personPhotos,
      archive.photos.flatMap((photo) =>
        photo.persons.map((person) => ({
          person_id: person,
          photo_id: photo.key,
        }))
      )
    )

    for (const document of archive.documents) {
      await transaction.create(documents, {
        ...newRow(),
        id: document.key,
        name: document.name,
        file_name: document.fileName,
        content_type: "application/pdf",
        type_id: idOf(documentTypeRows.ids, document.type),
        content: drawFakePdf(document.name),
      })
    }
    await transaction.createMany(
      personDocuments,
      archive.documents.flatMap((document) =>
        document.persons.map((person) => ({
          person_id: person,
          document_id: document.key,
        }))
      )
    )
  })
}