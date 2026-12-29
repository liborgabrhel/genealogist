import { column, table, type TableRow } from "remix/data-table"

import { DATE_PRECISIONS } from "../utils/public/date-text.ts"
import { RELATIONSHIP_TYPES } from "../utils/public/relationship-types.ts"
import { EVENT_ROLES, EVENT_TYPE_KEYS } from "./event-columns.ts"
import { GENDERS } from "./genders.ts"
import { KEPT_CHANGE_KINDS } from "./kept-change-kinds.ts"

/*
 * The tables as `db/migrations` creates them. The SQL there is the source of truth and
 * `tables.test.ts` holds these descriptions to it.
 */

const timestamps = {
  created_at: column.text(),
  updated_at: column.text(),
}

export const persons = table({
  name: "persons",
  columns: {
    id: column.text(),
    first_name: column.text().nullable(),
    last_name: column.text(),
    birth_last_name: column.text().nullable(),
    is_alive: column.boolean(),
    gender: column.enum(GENDERS).nullable(),
    nationality: column.text().nullable(),
    ethnicity: column.text().nullable(),
    religious_affiliation: column.text().nullable(),
    note: column.text().nullable(),
    ...timestamps,
  },
})

/** Written and read through `relationships.server.ts` alone, which knows that each is two rows. */
export const relationships = table({
  name: "relationships",
  columns: {
    id: column.text(),
    source_person_id: column.text(),
    target_person_id: column.text(),
    type: column.enum(RELATIONSHIP_TYPES),
    note: column.text().nullable(),
    ...timestamps,
  },
})

export const professions = table({
  name: "professions",
  columns: {
    id: column.text(),
    name: column.text(),
    description: column.text().nullable(),
    note: column.text().nullable(),
    ...timestamps,
  },
})

export const residences = table({
  name: "residences",
  columns: {
    id: column.text(),
    name: column.text(),
    description: column.text().nullable(),
    building_number: column.text().nullable(),
    street: column.text().nullable(),
    city: column.text().nullable(),
    postal_code: column.text().nullable(),
    country: column.text(),
    state: column.text().nullable(),
    coordinates: column.text().nullable(),
    note: column.text().nullable(),
    ...timestamps,
  },
})

export const photoTypes = table({
  name: "photo_types",
  columns: { id: column.text(), name: column.text(), ...timestamps },
})

export const photos = table({
  name: "photos",
  columns: {
    id: column.text(),
    name: column.text(),
    description: column.text().nullable(),
    alt_text: column.text().nullable(),
    file_name: column.text(),
    content_type: column.text(),
    type_id: column.text().nullable(),
    note: column.text().nullable(),
    ...timestamps,
    content: column.binary(),
  },
})

export const documentTypes = table({
  name: "document_types",
  columns: { id: column.text(), name: column.text(), ...timestamps },
})

export const documents = table({
  name: "documents",
  columns: {
    id: column.text(),
    name: column.text(),
    description: column.text().nullable(),
    file_name: column.text(),
    content_type: column.text(),
    type_id: column.text().nullable(),
    note: column.text().nullable(),
    ...timestamps,
    content: column.binary(),
  },
})

export const eventTypes = table({
  name: "event_types",
  columns: {
    id: column.text(),
    key: column.enum(EVENT_TYPE_KEYS).nullable(),
    name: column.text(),
    ...timestamps,
  },
})

export const events = table({
  name: "events",
  columns: {
    id: column.text(),
    name: column.text().nullable(),
    description: column.text().nullable(),
    date: column.text().nullable(),
    place: column.text().nullable(),
    note: column.text().nullable(),
    ...timestamps,
    date_precision: column.enum(DATE_PRECISIONS),
    end_date: column.text().nullable(),
    end_date_precision: column.enum(DATE_PRECISIONS).nullable(),
    type_id: column.text(),
    is_left_undated: column.boolean(),
  },
})

export const personProfessions = table({
  name: "person_professions",
  columns: { person_id: column.text(), profession_id: column.text() },
  primaryKey: ["person_id", "profession_id"],
})

export const personResidences = table({
  name: "person_residences",
  columns: { person_id: column.text(), residence_id: column.text() },
  primaryKey: ["person_id", "residence_id"],
})

export const personPhotos = table({
  name: "person_photos",
  columns: { person_id: column.text(), photo_id: column.text() },
  primaryKey: ["person_id", "photo_id"],
})

export const personDocuments = table({
  name: "person_documents",
  columns: { person_id: column.text(), document_id: column.text() },
  primaryKey: ["person_id", "document_id"],
})

export const personEvents = table({
  name: "person_events",
  columns: {
    person_id: column.text(),
    event_id: column.text(),
    role: column.enum(EVENT_ROLES).nullable(),
  },
  primaryKey: ["person_id", "event_id"],
})

/** Written and read through `kept-changes.server.ts` and the files beside it alone. */
export const keptChanges = table({
  name: "kept_changes",
  columns: {
    id: column.text(),
    kind: column.enum(KEPT_CHANGE_KINDS),
    schema_version: column.integer(),
    undone_at: column.text().nullable(),
    created_at: column.text(),
  },
})

/** `row_key`, `earlier` and `later` are JSON of the values by column. */
export const keptRows = table({
  name: "kept_rows",
  columns: {
    change_id: column.text(),
    position: column.integer(),
    table_name: column.text(),
    row_key: column.text(),
    earlier: column.text(),
    later: column.text().nullable(),
    outcome: column.enum(["returned", "waiting", "replaced"]).nullable(),
  },
  primaryKey: ["change_id", "position"],
})

/** Written and read through `sent-forms.server.ts` alone. `id` is the key the form came with. */
export const sentForms = table({
  name: "sent_forms",
  columns: {
    id: column.text(),
    fingerprint: column.text(),
    answer: column.text(),
    created_at: column.text(),
  },
})

export type PersonRow = TableRow<typeof persons>
export type RelationshipRow = TableRow<typeof relationships>
export type PhotoTypeRow = TableRow<typeof photoTypes>
export type PhotoRow = TableRow<typeof photos>
export type EventTypeRow = TableRow<typeof eventTypes>
export type EventRow = TableRow<typeof events>
export type PersonEventRow = TableRow<typeof personEvents>
export type KeptChangeRow = TableRow<typeof keptChanges>
export type KeptRow = TableRow<typeof keptRows>