import { mkdirSync } from "node:fs"
import { basename, dirname } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath } from "node:url"

import { type Database, rawSql } from "remix/data-table"
import { loadMigrations } from "remix/data-table/migrations/node"
import { createSqliteDatabase } from "remix/data-table/sqlite"

/**
 * The same default `remix.json` gives `remix db`. The `db:*` scripts read `.env` as `dev` and
 * `start` do, so the CLI and the app open one file.
 */
export const DEFAULT_DATABASE_PATH = "./db/genealogist.sqlite"

const MIGRATIONS_DIRECTORY = fileURLToPath(
  new URL("../../db/migrations", import.meta.url)
)

const WAIT_FOR_LOCK = "PRAGMA busy_timeout = 5000"

/** A database and the connection under it, which the app owns and closes. */
export type OpenDatabase = {
  close(): Promise<void>
  database: Database
}

/**
 * Opens the app's SQLite database.
 *
 * The connection is opened here rather than by `createSqliteDatabase`, because its config cannot
 * set the journal mode. A supplied connection gets none of the config's settings, so foreign keys
 * and the wait for a lock, both off by default, are turned on here too.
 */
export function openDatabase(path: string): OpenDatabase {
  // SQLite makes the file but not its folder; for ":memory:" the folder is the current one.
  mkdirSync(dirname(path), { recursive: true })
  const connection = new DatabaseSync(path)
  connection.exec("PRAGMA journal_mode = WAL")
  connection.exec("PRAGMA foreign_keys = ON")
  connection.exec(WAIT_FOR_LOCK)
  // What is deleted is overwritten too; SQLite would leave it in the free pages of the file.
  connection.exec("PRAGMA secure_delete = ON")

  const database = createSqliteDatabase(connection)

  return {
    async close() {
      // Closing the data-table database leaves a supplied connection open by design.
      await database.close()
      connection.close()
    },
    database,
  }
}

/** The name of the file, for a page to say. SQLite takes a path or a `file:` address of one. */
export function readDatabaseName(path: string): string {
  return basename(path.replace(/^file:/, "").replace(/\?.*$/, ""))
}

/** Applies every pending migration; the app calls it before its first request. */
export async function migrateDatabase(database: Database): Promise<void> {
  await database.migrate(await loadMigrations(MIGRATIONS_DIRECTORY))
}

/* It changes no row, and any table would do. */
const TAKE_WRITE_LOCK = rawSql("UPDATE persons SET id = id WHERE 0")

const queues = new WeakMap<Database, Promise<unknown>>()

/**
 * Runs a transaction once every one queued before it has settled.
 *
 * The app has one connection, and SQLite refuses a second `BEGIN` on it while another transaction
 * waits on an `await`, so every write goes through here.
 *
 * The lock for writing is taken first. SQLite refuses a transaction that has read before it writes at
 * once, without the wait for another program.
 */
export function runTransaction<T>(
  database: Database,
  run: (transaction: Database) => Promise<T>
): Promise<T> {
  return waitForTurn(database, () =>
    database.transaction(async (transaction) => {
      await transaction.exec(TAKE_WRITE_LOCK)
      return run(transaction)
    })
  )
}

/**
 * Moves what was written into the file and empties the log beside it, where deleted rows stay. The
 * answer is `false` when another program that reads the database is in the way.
 */
export async function emptyWriteAheadLog(database: Database): Promise<boolean> {
  // SQLite refuses it in the middle of a transaction.
  return waitForTurn(database, async () => {
    // The wait would stop the whole app, and this can be tried again.
    await database.exec(rawSql("PRAGMA busy_timeout = 0"))
    try {
      const { rows } = await database.exec(
        rawSql("PRAGMA wal_checkpoint(TRUNCATE)")
      )
      return rows![0]!["busy"] === 0
    } finally {
      await database.exec(rawSql(WAIT_FOR_LOCK))
    }
  })
}

function waitForTurn<T>(
  database: Database,
  turn: () => Promise<T>
): Promise<T> {
  const current = (queues.get(database) ?? Promise.resolve()).then(turn, turn)
  queues.set(
    database,
    current.catch(() => undefined)
  )
  return current
}