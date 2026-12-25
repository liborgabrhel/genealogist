import { type Database } from "remix/data-table"
import { type Middleware } from "remix/router"

import {
  findSentForm,
  rememberSentForm,
  type SentFormAnswer,
} from "../data/sent-forms.server.ts"
import { readFormFingerprint } from "../utils/form-fingerprint.ts"
import { readFormKey } from "../utils/form-key.ts"

/** The answer of every action that has saved its form: go and see what was done. */
const SAVED = 303

/**
 * Answers a form that comes a second time as it answered the first time, without the action (log 0013).
 *
 * The same form has the same key and the same values. With other values it is a new submission, and so
 * it is when the first one was refused, because only a saved form is remembered. The second one waits
 * for the first, which may still be saving.
 */
export function answerFormOnce(database: Database): Middleware {
  /** The last submission of each key that is still being answered. */
  const submissions = new Map<string, Promise<unknown>>()

  return async (context, next) => {
    const formData = context.get(FormData) as FormData
    const key = readFormKey(formData)
    if (key === undefined) return next()

    const answer = async () => {
      const fingerprint = await readFormFingerprint(context.url, formData)
      const earlier = await findSentForm(database, key, fingerprint)
      if (earlier !== undefined) {
        return new Response(null, { headers: earlier, status: SAVED })
      }

      const response = await next()
      if (response.status === SAVED) {
        await remember(database, key, fingerprint, [...response.headers])
      }
      return response
    }

    const submission = (submissions.get(key) ?? Promise.resolve()).then(
      answer,
      answer
    )
    submissions.set(key, submission)
    try {
      return await submission
    } finally {
      if (submissions.get(key) === submission) submissions.delete(key)
    }
  }
}

/** The form is saved by now, so whoever sent it gets the answer even when it cannot be remembered. */
async function remember(
  database: Database,
  key: string,
  fingerprint: string,
  answer: SentFormAnswer
) {
  try {
    await rememberSentForm(database, key, fingerprint, answer)
  } catch (error) {
    console.error(error)
  }
}