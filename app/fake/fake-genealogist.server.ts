import { randomUUID } from "node:crypto"
import { DatabaseSync } from "node:sqlite"

import { openDatabase } from "../data/database.server.ts"
import { createGenealogist, type Genealogist } from "../genealogist.server.ts"
import { type FakeArchive } from "./fake-archive.ts"
import { writeArchive } from "./write-archive.server.ts"

/** The app on an archive in memory, whose database can be locked from outside. */
export type FakeGenealogist = Genealogist & {
  /** Refuses the app every write until it is called with `false`. */
  lock(isLocked: boolean): void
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
  const path = `file:genealogist-${randomUUID()}?mode=memory&cache=shared`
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

  const locker = new DatabaseSync(path)

  return {
    async close() {
      locker.close()
      await app.close()
    },
    fetch: (request) => app.fetch(request),
    lock(isLocked) {
      if (isLocked === locker.isTransaction) return
      // An open write transaction is what another program using the file would hold.
      locker.exec(isLocked ? "BEGIN IMMEDIATE" : "ROLLBACK")
    },
  }
}