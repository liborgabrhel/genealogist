import { randomUUID } from "node:crypto"
import { DatabaseSync } from "node:sqlite"

import { openDatabase } from "../data/database.server.ts"
import { createGenealogist, type Genealogist } from "../genealogist.server.ts"
import { type FakeArchive } from "./fake-archive.ts"
import { writeArchive } from "./write-archive.server.ts"

/**
 * What is wrong with the database: `locked` refuses every write, `unreadable` every read as well,
 * and `broken` lacks a table that every page asks for.
 */
export type DatabaseTrouble = "locked" | "unreadable" | "broken"

/** The app on an archive in memory, whose database can be troubled from outside. */
export type FakeGenealogist = Genealogist & {
  /** Puts the last trouble right and causes this one, or none. */
  trouble(trouble: DatabaseTrouble | undefined): void
}

/**
 * Starts the app on a described archive.
 *
 * The app opens its database by a path, so this one has a name: SQLite shares a database in memory
 * among the connections of one process that name it, and drops it when the last of them closes.
 */
export async function createFakeGenealogist(
  archive: FakeArchive,
  nodeEnv: string | undefined
): Promise<FakeGenealogist> {
  const name = `genealogist-${randomUUID().slice(0, 8)}.sqlite`
  const path = `file:${name}?mode=memory&cache=shared`
  const app = await createGenealogist({
    DATABASE_PATH: path,
    NODE_ENV: nodeEnv,
  })

  const connection = openDatabase(path)
  try {
    await writeArchive(connection.database, archive)
  } catch (error) {
    await app.close()
    throw error
  } finally {
    await connection.close()
  }

  const troublemaker = new DatabaseSync(path)
  let current: DatabaseTrouble | undefined

  return {
    async close() {
      troublemaker.close()
      await app.close()
    },
    fetch: (request) => app.fetch(request),
    trouble(trouble) {
      if (trouble === current) return
      if (troublemaker.isTransaction) troublemaker.exec("ROLLBACK")
      if (current === "broken") {
        troublemaker.exec("ALTER TABLE photos_away RENAME TO photos")
      }
      current = trouble

      // An open write transaction is what another program using the file would hold.
      if (trouble === "locked") troublemaker.exec("BEGIN IMMEDIATE")
      if (trouble === "unreadable") {
        // In memory a changed schema keeps the other connections from reading too.
        troublemaker.exec("BEGIN IMMEDIATE; CREATE TABLE trouble (id TEXT)")
      }
      if (trouble === "broken") {
        troublemaker.exec("ALTER TABLE photos RENAME TO photos_away")
      }
    },
  }
}