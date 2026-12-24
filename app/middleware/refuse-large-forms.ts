import {
  MaxFileSizeExceededError,
  MaxTotalSizeExceededError,
} from "remix/form-data-parser"
import { type Middleware } from "remix/router"

/** Answers a form whose file is over the limit with a 413 instead of an error. */
export function refuseLargeForms(): Middleware {
  return async (_context, next) => {
    try {
      return await next()
    } catch (error) {
      if (
        error instanceof MaxFileSizeExceededError ||
        error instanceof MaxTotalSizeExceededError
      ) {
        return new Response("The file is too large.", { status: 413 })
      }
      throw error
    }
  }
}