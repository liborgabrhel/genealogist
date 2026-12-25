import { type Database } from "remix/data-table"

import { emptyWriteAheadLog, runTransaction } from "./database.server.ts"
import { isExpired } from "./kept-changes.server.ts"
import { isForgotten } from "./sent-forms.server.ts"
import { keptChanges, sentForms } from "./tables.ts"

const PAUSE = 5 * 60 * 1000

/**
 * Forgets the changes that can no longer be taken back, so that what was deleted is gone for good, and
 * the answers to the forms sent long ago: now, which finds those of the time the app was stopped, and
 * then again and again. A failure is only logged, because the app works without it and the next turn
 * tries again.
 */
export async function startCleaning(
  database: Database
): Promise<{ stop(): Promise<void> }> {
  // The app may have stopped between the two steps.
  let isLogEmpty = false
  const clean = async () => {
    try {
      if (await removeExpiredRows(database)) isLogEmpty = false
      if (!isLogEmpty) isLogEmpty = await emptyWriteAheadLog(database)
    } catch (error) {
      console.error(error)
    }
  }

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

/** Whether there were any. */
async function removeExpiredRows(database: Database): Promise<boolean> {
  const areChanges = isExpired()
  const areForms = isForgotten()
  // Asked first, because deleting nothing would still wait for another program that writes.
  const count =
    (await database.query(keptChanges).where(areChanges).count()) +
    (await database.query(sentForms).where(areForms).count())
  if (count === 0) return false

  await runTransaction(database, async (transaction) => {
    await transaction.deleteMany(keptChanges, { where: areChanges })
    await transaction.deleteMany(sentForms, { where: areForms })
  })
  return true
}