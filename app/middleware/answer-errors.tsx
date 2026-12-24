import { Renderer, type RenderFunction } from "remix/middleware/render"
import { type Middleware } from "remix/router"

import {
  DatabaseErrorPage,
  UnexpectedErrorPage,
} from "../actions/failure-pages.tsx"
import { readDatabaseError } from "../data/database-error.server.ts"
import { findReturnAddress } from "../utils/find-return-address.ts"

type Options = {
  /** The name of the database's file, as its page says it. */
  databaseName: string
  /** Shows what the error says. */
  isDevelopment: boolean
}

/**
 * Answers an error of an action with a page of the app: 10c when the database cannot be used, a
 * plain one for the rest. Its panel has no numbers, because counting them may be what failed. When
 * not even this page can be drawn, the error goes on to `renderError()`.
 */
export function answerErrors(options: Options): Middleware {
  const { databaseName, isDevelopment } = options

  return async (context, next) => {
    const { request } = context
    // `render()` above this one has put it there; `countForPanel()` below puts its own over it.
    const render = context.get(Renderer) as RenderFunction

    try {
      return await next()
    } catch (error) {
      if (request.signal.aborted) throw error
      console.error(error)

      const databaseError = readDatabaseError(error)
      const isDatabaseLost =
        databaseError !== undefined && databaseError.kind !== "other"
      const status = isDatabaseLost ? 503 : 500

      // Only a person opening a page needs one; a script or an image gets the bare answer.
      if (!request.headers.get("Accept")?.includes("text/html")) {
        return new Response("The request failed", { status })
      }
      // An answer to a form has no address of its own that could be opened again.
      const retryHref =
        request.method === "GET" ? request.url : findReturnAddress(request)

      return render(
        isDatabaseLost ? (
          <DatabaseErrorPage
            databaseName={databaseName}
            error={databaseError}
            retryHref={retryHref}
          />
        ) : (
          <UnexpectedErrorPage
            details={
              isDevelopment && error instanceof Error
                ? [databaseError?.code, error.stack].filter(Boolean).join("\n")
                : undefined
            }
            retryHref={retryHref}
          />
        ),
        { status }
      )
    }
  }
}