import { type Database, sql } from "remix/data-table"

/** A file kept in the database, as a response sends it. */
export type StoredFile = {
  content: Uint8Array<ArrayBuffer>
  contentType: string
  name: string
}

export async function findPhotoFile(
  database: Database,
  id: string
): Promise<StoredFile | null> {
  const { rows } = await database.exec(
    sql`SELECT id AS name, content_type, content FROM photos WHERE id = ${id}`
  )
  return toStoredFile(rows?.[0])
}

export async function findDocumentFile(
  database: Database,
  fileName: string
): Promise<StoredFile | null> {
  const { rows } = await database.exec(
    sql`SELECT file_name AS name, content_type, content FROM documents WHERE file_name = ${fileName}`
  )
  return toStoredFile(rows?.[0])
}

function toStoredFile(
  row: Record<string, unknown> | undefined
): StoredFile | null {
  if (row === undefined) return null
  return {
    content: row["content"] as Uint8Array<ArrayBuffer>,
    contentType: String(row["content_type"]),
    name: String(row["name"]),
  }
}