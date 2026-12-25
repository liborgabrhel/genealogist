import { and, type Database, eq, gt, lte } from "remix/data-table"

import { runTransaction } from "./database.server.ts"
import { sentForms } from "./tables.ts"

/*
 * What the app answered to each form it saved, so that the same form sent once more ends where the
 * first one did (log 0013).
 */

/** As long as what was deleted is kept (log 0012), because the answer can name a person too. */
const REMEMBERED_FOR = 60 * 60 * 1000

/** The headers of an answer, by which the browser goes to the next page. */
export type SentFormAnswer = [name: string, value: string][]

/** The answer to the form with the key, unless something else was sent under it last. */
export async function findSentForm(
  database: Database,
  key: string,
  fingerprint: string
): Promise<SentFormAnswer | undefined> {
  const sentForm = await database.findOne(sentForms, {
    where: and(
      eq("id", key),
      eq("fingerprint", fingerprint),
      gt("created_at", readLimit())
    ),
  })
  return sentForm === null
    ? undefined
    : (JSON.parse(sentForm.answer) as SentFormAnswer)
}

/** Remembers the answer in place of the last one under the same key. */
export async function rememberSentForm(
  database: Database,
  key: string,
  fingerprint: string,
  answer: SentFormAnswer
): Promise<void> {
  await runTransaction(database, async (transaction) => {
    await transaction.delete(sentForms, key)
    await transaction.create(sentForms, {
      id: key,
      fingerprint,
      answer: JSON.stringify(answer),
      created_at: new Date().toISOString(),
    })
  })
}

/** What a remembered form is once its time has passed. */
export const isForgotten = () => lte("created_at", readLimit())

const readLimit = () => new Date(Date.now() - REMEMBERED_FOR).toISOString()