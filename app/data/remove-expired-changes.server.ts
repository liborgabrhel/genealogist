import { type Database, lte } from "remix/data-table"

import { emptyWriteAheadLog, runTransaction } from "./database.server.ts"
import { KEPT_FOR } from "./kept-changes.server.ts"
import { keptChanges } from "./tables.ts"

const PAUSE = 5 * 60 * 1000

/** Forgets the changes that can no longer be taken back, so that what was deleted is gone for good. */
export async function removeExpiredChanges(database: Database): Promise<void> {
  const where = lte("created_at", new Date(Date.now() - KEPT_FOR).toISOString())
  // Asked first, because deleting nothing would still wait for another program that writes.
  if ((await database.query(keptChanges).where(where).count()) === 0) return
  await runTransaction(database, (transaction) =>
    transaction.deleteMany(keptChanges, { where })
  )
  await emptyWriteAheadLog(database)
}

/**
 * Removes the expired changes now, which finds those of the time the app was stopped, and then again
 * and again. A failure is only logged: the app works without it and the next turn tries again.
 */
export async function startCleaning(
  database: Database
): Promise<{ stop(): Promise<void> }> {
  const clean = () => removeExpiredChanges(database).catch(console.error)
  let current = clean()
  await current
  const timer = setInterval(() => {
    current = clean()
  }, PAUSE)
  timer.unref()

  return {
    async stop() {
      clearInterval(timer)
      await current
    },
  }
}