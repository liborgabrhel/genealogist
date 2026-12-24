import { type Database } from "remix/data-table"
import { createContextKey, type Middleware } from "remix/router"

const databaseKey = createContextKey<Database>()

/** Hands every action the app's database as `context.database`. */
export function loadDatabase(database: Database): Middleware<{
  key: typeof databaseKey
  value: Database
  property: "database"
}> {
  return (context, next) => {
    context.set(databaseKey, database, { property: "database" })
    return next()
  }
}