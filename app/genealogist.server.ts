import { renderError } from "./actions/error-page.tsx"
import { createAssets } from "./assets.ts"
import {
  DEFAULT_DATABASE_PATH,
  migrateDatabase,
  openDatabase,
  readDatabaseName,
} from "./data/database.server.ts"
import { startCleaning } from "./data/remove-expired-changes.server.ts"
import { createAppRouter } from "./router.ts"

type Environment = {
  DATABASE_PATH?: string
  NODE_ENV?: string
}

/** The running app: what answers its requests and what stops it. */
export type Genealogist = {
  close(): Promise<void>
  fetch(request: Request): Promise<Response>
}

/** Opens and migrates the database and resolves once the app can answer. */
export async function createGenealogist(
  environment: Environment
): Promise<Genealogist> {
  const { DATABASE_PATH, NODE_ENV } = environment
  const connection = openDatabase(DATABASE_PATH || DEFAULT_DATABASE_PATH)

  try {
    await migrateDatabase(connection.database)
  } catch (error) {
    await connection.close()
    throw error
  }

  const cleaning = await startCleaning(connection.database)
  const assets = createAssets(NODE_ENV)
  const router = createAppRouter({
    assets,
    database: connection.database,
    databaseName: readDatabaseName(DATABASE_PATH || DEFAULT_DATABASE_PATH),
    isDevelopment: NODE_ENV === "development",
    isLogging: NODE_ENV !== "test",
  })

  return {
    async close() {
      await cleaning.stop()
      await Promise.allSettled([assets.close(), connection.close()])
    },
    async fetch(request) {
      try {
        return await router.fetch(request)
      } catch (error) {
        // A request the browser gave up on rejects with its own abort reason.
        if (request.signal.aborted && error === request.signal.reason) {
          return new Response(null, { status: 499 })
        }
        console.error(error)
        return renderError(error, { isDevelopment: NODE_ENV === "development" })
      }
    },
  }
}